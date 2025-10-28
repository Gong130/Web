// ====== 常量与元素 ======
const searchInput = document.getElementById("search-input");
const searchBtn = document.getElementById("search-btn");
const mealsContainer = document.getElementById("meals");
const resultHeading = document.getElementById("result-heading");
const errorContainer = document.getElementById("error-container");
const mealDetails = document.getElementById("meal-details");
const mealDetailsContent = document.querySelector(".meal-details-content");
const backBtn = document.getElementById("back-btn");
const closeBtn = document.getElementById("close-btn");

const BASE_URL = "https://www.themealdb.com/api/json/v1/1/";
const SEARCH_URL = `${BASE_URL}search.php?s=`; // 根据菜名搜索
const LOOKUP_URL = `${BASE_URL}lookup.php?i=`; // 根据 id 查详情

// ====== 事件绑定 ======
searchBtn.addEventListener("click", searchMeals);
searchInput.addEventListener("keypress", (e) => { if (e.key === "Enter") searchMeals(); });
mealsContainer.addEventListener("click", handleMealClick);
backBtn.addEventListener("click", hideDetails);
closeBtn.addEventListener("click", hideDetails);
mealDetails.addEventListener("click", (e) => { if (e.target === mealDetails) hideDetails(); });

// ====== 加载上次搜索（可选增强） ======
try {
  const last = JSON.parse(localStorage.getItem("lastSearch") || "null");
  if (last && Array.isArray(last.meals)) {
    resultHeading.textContent = `上次搜索："${last.term}"`;
    displayMeals(last.meals);
  }
} catch {}

// ====== 搜索函数 ======
async function searchMeals() {
  const term = searchInput.value.trim();
  if (!term) {
    showError("请输入要搜索的关键词");
    return;
  }
  try {
    setBusy(`正在搜索 \"${term}\" ...`);
    const res = await fetch(`${SEARCH_URL}${encodeURIComponent(term)}`);
    const data = await res.json();
    if (!data.meals) {
      clearMeals();
      showError(`没有找到与 \"${term}\" 匹配的菜谱，换个词试试！`);
      return;
    }
    resultHeading.textContent = `“${term}” 的搜索结果：`;
    displayMeals(data.meals);
    // 保存最近一次搜索
    try { localStorage.setItem("lastSearch", JSON.stringify({ term, meals: data.meals })); } catch {}
    searchInput.value = "";
  } catch (err) {
    showError("网络或服务异常，请稍后再试。");
  }
}

// ====== 渲染网格 ======
function displayMeals(meals) {
  mealsContainer.innerHTML = "";
  meals.forEach((meal) => {
    mealsContainer.insertAdjacentHTML("beforeend", `
      <article class="meal" data-meal-id="${meal.idMeal}" tabindex="0" aria-label="查看 ${escapeHtml(meal.strMeal)} 详情">
        <img src="${meal.strMealThumb}" alt="${escapeHtml(meal.strMeal)}" loading="lazy" />
        <div class="meal-info">
          <h3 class="meal-title">${escapeHtml(meal.strMeal)}</h3>
          ${meal.strCategory ? `<div class="meal-category">${escapeHtml(meal.strCategory)}</div>` : ""}
        </div>
      </article>
    `);
  });
}

// ====== 点击卡片看详情 ======
async function handleMealClick(e) {
  const mealEl = e.target.closest(".meal");
  if (!mealEl) return;
  const mealId = mealEl.getAttribute("data-meal-id");
  try {
    setBusy("正在加载详情...");
    const res = await fetch(`${LOOKUP_URL}${mealId}`);
    const data = await res.json();
    if (data.meals && data.meals[0]) {
      renderDetails(data.meals[0]);
    }
  } catch {
    showError("无法加载菜谱详情，请稍后重试。");
  }
}

function renderDetails(meal) {
  const ingredients = [];
  for (let i = 1; i <= 20; i++) {
    const ing = meal[`strIngredient${i}`];
    const mea = meal[`strMeasure${i}`];
    if (ing && ing.trim() !== "") {
      ingredients.push({ ingredient: ing, measure: mea });
    }
  }
  mealDetailsContent.innerHTML = `
    <img src="${meal.strMealThumb}" alt="${escapeHtml(meal.strMeal)}" class="meal-details-img" />
    <h2 id="detail-title" class="meal-details-title">${escapeHtml(meal.strMeal)}</h2>
    <div class="meal-details-category"><span>${escapeHtml(meal.strCategory || "未分类")}</span></div>
    <div class="meal-details-instructions">
      <h3>步骤</h3>
      <p>${nl2br(escapeHtml(meal.strInstructions || "无"))}</p>
    </div>
    <div class="meal-details-ingredients">
      <h3>配料</h3>
      <ul class="ingredients-list">
        ${ingredients.map(item => `<li><i class="fas fa-check-circle"></i> ${escapeHtml(item.measure || "")} ${escapeHtml(item.ingredient)}</li>`).join("")}
      </ul>
    </div>
    ${ meal.strYoutube ? `<a class="youtube-link" href="${meal.strYoutube}" target="_blank" rel="noreferrer"><i class="fab fa-youtube"></i> 查看视频</a>` : "" }
  `;
  mealDetails.classList.remove("hidden");
  mealDetails.focus();
}

function hideDetails() {
  mealDetails.classList.add("hidden");
}

// ====== 辅助函数 ======
function showError(msg) {
  errorContainer.textContent = msg;
  errorContainer.classList.remove("hidden");
  resultHeading.textContent = "";
}
function clearMeals() { mealsContainer.innerHTML = ""; }
function setBusy(text) {
  errorContainer.classList.add("hidden");
  resultHeading.textContent = text || "";
}
function escapeHtml(str) {
  return String(str).replace(/[&<>"']|'/g, s => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;','\'':'&#39;'}[s]));
}
function nl2br(str) { return String(str).replace(/\n/g, '<br>'); }

// CORS 说明：TheMealDB 已设置 "Access-Control-Allow-Origin: *"，可直接在前端调用。
