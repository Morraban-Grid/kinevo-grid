use std::{
    collections::HashMap,
    sync::{Arc, Mutex},
    time::{Duration, Instant},
};

const PRUNE_THRESHOLD: usize = 10_000;

struct Entry {
    failures: u32,
    window_start: Instant,
}

/// In-memory fixed-window limiter for failed logins, keyed by (normalized) email.
///
/// Trade-offs: it is per process and resets on restart, and keying by email lets
/// someone temporarily lock a known email out. See `docs/security.md`.
#[derive(Clone)]
pub struct LoginLimiter {
    entries: Arc<Mutex<HashMap<String, Entry>>>,
    max_failures: u32,
    window: Duration,
}

impl LoginLimiter {
    pub fn new(max_failures: u32, window: Duration) -> Self {
        Self {
            entries: Arc::default(),
            max_failures,
            window,
        }
    }

    fn lock(&self) -> std::sync::MutexGuard<'_, HashMap<String, Entry>> {
        // A poisoned lock only means another thread panicked; the data is still usable.
        self.entries.lock().unwrap_or_else(|e| e.into_inner())
    }

    /// `Err(seconds_until_retry)` when the key is currently blocked.
    pub fn check(&self, key: &str) -> Result<(), u64> {
        self.check_at(key, Instant::now())
    }

    pub fn record_failure(&self, key: &str) {
        self.record_failure_at(key, Instant::now());
    }

    pub fn reset(&self, key: &str) {
        self.lock().remove(key);
    }

    pub(crate) fn check_at(&self, key: &str, now: Instant) -> Result<(), u64> {
        let mut entries = self.lock();
        let Some(entry) = entries.get(key) else {
            return Ok(());
        };
        let elapsed = now.saturating_duration_since(entry.window_start);
        if elapsed >= self.window {
            entries.remove(key);
            return Ok(());
        }
        if entry.failures >= self.max_failures {
            return Err((self.window - elapsed).as_secs().max(1));
        }
        Ok(())
    }

    pub(crate) fn record_failure_at(&self, key: &str, now: Instant) {
        let mut entries = self.lock();
        if entries.len() > PRUNE_THRESHOLD {
            let window = self.window;
            entries.retain(|_, e| now.saturating_duration_since(e.window_start) < window);
        }
        let entry = entries.entry(key.to_string()).or_insert(Entry {
            failures: 0,
            window_start: now,
        });
        if now.saturating_duration_since(entry.window_start) >= self.window {
            entry.failures = 0;
            entry.window_start = now;
        }
        entry.failures += 1;
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    const WINDOW: Duration = Duration::from_secs(900);

    fn limiter() -> LoginLimiter {
        LoginLimiter::new(5, WINDOW)
    }

    #[test]
    fn allows_up_to_the_maximum_failures_then_blocks() {
        let (l, t0) = (limiter(), Instant::now());
        for _ in 0..4 {
            l.record_failure_at("a@x.com", t0);
            assert!(l.check_at("a@x.com", t0).is_ok());
        }
        l.record_failure_at("a@x.com", t0);
        assert_eq!(l.check_at("a@x.com", t0), Err(900));
    }

    #[test]
    fn reports_the_remaining_time() {
        let (l, t0) = (limiter(), Instant::now());
        for _ in 0..5 {
            l.record_failure_at("a@x.com", t0);
        }
        assert_eq!(
            l.check_at("a@x.com", t0 + Duration::from_secs(600)),
            Err(300)
        );
    }

    #[test]
    fn unblocks_after_the_window() {
        let (l, t0) = (limiter(), Instant::now());
        for _ in 0..5 {
            l.record_failure_at("a@x.com", t0);
        }
        assert!(l.check_at("a@x.com", t0 + WINDOW).is_ok());
        // A new failure starts a fresh window.
        l.record_failure_at("a@x.com", t0 + WINDOW);
        assert!(l.check_at("a@x.com", t0 + WINDOW).is_ok());
    }

    #[test]
    fn reset_clears_the_counter() {
        let (l, t0) = (limiter(), Instant::now());
        for _ in 0..5 {
            l.record_failure_at("a@x.com", t0);
        }
        l.reset("a@x.com");
        assert!(l.check_at("a@x.com", t0).is_ok());
    }

    #[test]
    fn keys_are_independent() {
        let (l, t0) = (limiter(), Instant::now());
        for _ in 0..5 {
            l.record_failure_at("a@x.com", t0);
        }
        assert!(l.check_at("b@x.com", t0).is_ok());
    }
}
