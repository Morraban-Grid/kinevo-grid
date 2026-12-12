use axum::{Json, extract::State};
use serde::Serialize;
use uuid::Uuid;

use crate::{AppState, auth::extractor::AuthUser, error::AppError};

#[derive(sqlx::FromRow)]
struct ItemRow {
    id: Uuid,
    plan_id: Uuid,
    title: String,
    description: String,
    calories: i32,
    goal: String,
}

#[derive(Serialize)]
struct Item {
    id: Uuid,
    title: String,
    description: String,
    calories: i32,
    goal: String,
}

#[derive(Serialize)]
pub struct Plan {
    id: Uuid,
    name: String,
    total_calories: i32,
    items: Vec<Item>,
}

pub async fn list_plans(
    State(state): State<AppState>,
    _user: AuthUser,
) -> Result<Json<Vec<Plan>>, AppError> {
    let plans =
        sqlx::query_as::<_, (Uuid, String)>("SELECT id, name FROM nutrition_plans ORDER BY name")
            .fetch_all(&state.db)
            .await?;
    let items = sqlx::query_as::<_, ItemRow>(
        "SELECT id, plan_id, title, description, calories, goal \
         FROM nutrition_items ORDER BY plan_id, position",
    )
    .fetch_all(&state.db)
    .await?;

    let plans = plans
        .into_iter()
        .map(|(id, name)| {
            let items: Vec<Item> = items
                .iter()
                .filter(|item| item.plan_id == id)
                .map(|item| Item {
                    id: item.id,
                    title: item.title.clone(),
                    description: item.description.clone(),
                    calories: item.calories,
                    goal: item.goal.clone(),
                })
                .collect();
            Plan {
                id,
                name,
                total_calories: items.iter().map(|item| item.calories).sum(),
                items,
            }
        })
        .collect();
    Ok(Json(plans))
}
