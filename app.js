let lastMeals = [];
let lastQuery = "";

// --- Helpers ---
function toast(msg) {
  const el = document.getElementById("toast");
  el.textContent = msg;
  el.classList.add("show");
  setTimeout(() => el.classList.remove("show"), 1400);
}

function getFavourites() {
  try {
    return JSON.parse(localStorage.getItem("favourites") || "[]");
  } catch {
    return [];
  }
}

function setFavourites(favs) {
  localStorage.setItem("favourites", JSON.stringify(favs));
}

function isFavourited(idMeal) {
  return getFavourites().some((m) => m.idMeal === idMeal);
}

// Wait until page loads
document.addEventListener("DOMContentLoaded", () => {
  document.getElementById("search-btn").addEventListener("click", fetchMeal);
  document.getElementById("search-input").addEventListener("keypress", (e) => {
    if (e.key === "Enter") fetchMeal();
  });
});

function fetchMeal() {
  const query = document.getElementById("search-input").value.trim();
  const container = document.getElementById("result");

  if (!query) {
    alert("Please enter a meal name.");
    return;
  }

  lastQuery = query;
  container.innerHTML = "<p>Loading...</p>";

  fetch(`https://www.themealdb.com/api/json/v1/1/search.php?s=${encodeURIComponent(query)}`)
    .then((res) => res.json())
    .then((data) => {
      if (!data.meals) {
        container.innerHTML = "<p>No meals found.</p>";
        lastMeals = [];
        return;
      }

      lastMeals = data.meals;
      renderResults(lastMeals);
    })
    .catch(() => {
      container.innerHTML = "<p>Error fetching meals.</p>";
    });
}

// Render search result cards
function renderResults(meals) {
  const container = document.getElementById("result");

  container.innerHTML = `
    <div style="display:flex; gap:10px; align-items:center; margin-bottom:12px;">
      <button class="btn" onclick="showFavourites()">⭐ Favourites</button>
      <span style="color:#666;">Showing ${meals.length} result(s)${lastQuery ? ` for "${lastQuery}"` : ""}</span>
    </div>
    <div class="results-grid" id="grid"></div>
  `;

  const grid = document.getElementById("grid");

  meals.forEach((meal) => {
    grid.innerHTML += `
      <div class="meal-details" onclick="showRecipe('${meal.idMeal}')">
        <h2 style="margin-top:0;">${meal.strMeal}</h2>
        <p><strong>Cuisine/Origin:</strong> ${meal.strArea}</p>
        <img src="${meal.strMealThumb}" alt="${meal.strMeal}">
      </div>
    `;
  });
}

// Show full recipe when clicked
function showRecipe(mealID) {
  const container = document.getElementById("result");
  container.innerHTML = "<p>Loading recipe...</p>";

  fetch(`https://www.themealdb.com/api/json/v1/1/lookup.php?i=${mealID}`)
    .then((res) => res.json())
    .then((data) => {
      const meal = data.meals[0];

      let ingredients = "";
      for (let i = 1; i <= 20; i++) {
        const ing = meal[`strIngredient${i}`];
        const meas = meal[`strMeasure${i}`];
        if (ing && ing.trim()) ingredients += `<li>${ing} - ${meas}</li>`;
      }

      const favText = isFavourited(meal.idMeal) ? "★ Saved" : "☆ Save";

      container.innerHTML = `
        <div class="recipe-view">
          <div style="display:flex; gap:10px; align-items:center; margin-bottom:12px;">
            <button class="btn" onclick="backToResults()">← Back</button>
            <button class="btn btn-primary" onclick="toggleFavourite('${meal.idMeal}')">${favText}</button>
            <button class="btn" onclick="showFavourites()">⭐ Favourites</button>
          </div>

          <div class="meal-details" style="cursor:default;">
            <h2 style="margin-top:0;">${meal.strMeal}</h2>
            <p><strong>Cuisine:</strong> ${meal.strArea}</p>
            <img src="${meal.strMealThumb}" alt="${meal.strMeal}">

            <h3>Ingredients</h3>
            <ul>${ingredients}</ul>

            <h3>Instructions</h3>
            <p class="instructions">${meal.strInstructions}</p>

            ${
              meal.strYoutube
                ? `<p><a href="${meal.strYoutube}" target="_blank" rel="noreferrer">Watch on YouTube</a></p>`
                : ""
            }
          </div>
        </div>
      `;
    })
    .catch(() => {
      container.innerHTML = "<p>Could not load recipe. Try again.</p>";
    });
}

// Back to previous search results
function backToResults() {
  if (lastMeals.length) renderResults(lastMeals);
  else document.getElementById("result").innerHTML = "<p>No previous results.</p>";
}

// Favourites: save/remove
function toggleFavourite(mealID) {
  fetch(`https://www.themealdb.com/api/json/v1/1/lookup.php?i=${mealID}`)
    .then((res) => res.json())
    .then((data) => {
      const meal = data.meals[0];
      const favs = getFavourites();

      const exists = favs.some((m) => m.idMeal === meal.idMeal);

      let updated;
      if (exists) {
        updated = favs.filter((m) => m.idMeal !== meal.idMeal);
        setFavourites(updated);
        toast("Removed from favourites");
      } else {
        updated = [...favs, { idMeal: meal.idMeal, strMeal: meal.strMeal, strMealThumb: meal.strMealThumb, strArea: meal.strArea }];
        setFavourites(updated);
        toast("Saved to favourites ⭐");
      }

      // Refresh the recipe view button text
      showRecipe(mealID);
    });
}

function showFavourites() {
  const favs = getFavourites();
  const container = document.getElementById("result");

  if (!favs.length) {
    container.innerHTML = `
      <div class="recipe-view">
        <button class="btn" onclick="backToResults()">← Back</button>
        <h2>No favourites yet</h2>
        <p>Open a recipe and press “Save”.</p>
      </div>
    `;
    return;
  }

  // Reuse results renderer style
  lastQuery = "";
  lastMeals = lastMeals.length ? lastMeals : [];
  container.innerHTML = `
    <div style="display:flex; gap:10px; align-items:center; margin-bottom:12px;">
      <button class="btn" onclick="backToResults()">← Back</button>
      <span style="color:#666;">Your favourites (${favs.length})</span>
    </div>
    <div class="results-grid" id="grid"></div>
  `;

  const grid = document.getElementById("grid");
  favs.forEach((meal) => {
    grid.innerHTML += `
      <div class="meal-details" onclick="showRecipe('${meal.idMeal}')">
        <h2 style="margin-top:0;">${meal.strMeal}</h2>
        <p><strong>Cuisine/Origin:</strong> ${meal.strArea}</p>
        <img src="${meal.strMealThumb}" alt="${meal.strMeal}">
      </div>
    `;
  });
}