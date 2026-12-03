const tools = [
  {
    name: "Leonardo AI",
    url: "https://leonardo.ai",
    categories: ["image", "design"],
    price: 0,
    hasFreePlan: true,
    hasTrial: true,
    difficulty: "easy",
    rating: 4.5
  },
  {
    name: "Canva AI",
    url: "https://canva.com",
    categories: ["image", "design", "presentation"],
    price: 0,
    hasFreePlan: true,
    hasTrial: true,
    difficulty: "easy",
    rating: 4.3
  },
  {
    name: "Midjourney",
    url: "https://midjourney.com",
    categories: ["image", "art"],
    price: 10,
    hasFreePlan: false,
    hasTrial: false,
    difficulty: "medium",
    rating: 4.8
  }
];

const weights = {
  goal: 0.35,
  budget: 0.25,
  experience: 0.15,
  quality: 0.15,
  freePlan: 0.10
};

function getGoalScore(tool, user) {
  return tool.categories.includes(user.goal) ? 100 : 0;
}

function getBudgetScore(tool, user) {
  if (tool.price === 0) return 100;
  if (tool.price <= user.budget) return 80;
  if (tool.price <= user.budget * 1.5) return 40;
  return 0;
}

function getExperienceScore(tool, user) {
  const scores = {
    easy: { beginner: 100, intermediate: 80, advanced: 70 },
    medium: { beginner: 60, intermediate: 100, advanced: 90 },
    hard: { beginner: 20, intermediate: 70, advanced: 100 }
  };

  return scores[tool.difficulty][user.experience];
}

function getQualityScore(tool) {
  return tool.rating * 20;
}

function getFreePlanScore(tool, user) {
  if (user.budget === 0) return tool.hasFreePlan ? 100 : 0;
  if (tool.hasFreePlan) return 100;
  if (tool.hasTrial) return 60;
  return 0;
}

function buildReasons(tool, user, scores) {
  const reasons = [];

  if (scores.goalScore === 100) reasons.push("مناسبة لهدفك");
  if (tool.price === 0) reasons.push("مجانية بالكامل");
  if (tool.hasFreePlan) reasons.push("توفر خطة مجانية");
  if (tool.difficulty === "easy" && user.experience === "beginner") {
    reasons.push("سهلة للمبتدئين");
  }
  if (tool.rating >= 4.5) reasons.push("تقييم مرتفع");

  return reasons;
}

function scoreTool(tool, user) {
  const goalScore = getGoalScore(tool, user);
  const budgetScore = getBudgetScore(tool, user);
  const experienceScore = getExperienceScore(tool, user);
  const qualityScore = getQualityScore(tool);
  const freePlanScore = getFreePlanScore(tool, user);

  const score =
    weights.goal * goalScore +
    weights.budget * budgetScore +
    weights.experience * experienceScore +
    weights.quality * qualityScore +
    weights.freePlan * freePlanScore;

  return {
    ...tool,
    score: Math.round(score),
    reasons: buildReasons(tool, user, {
      goalScore,
      budgetScore,
      experienceScore,
      qualityScore,
      freePlanScore
    })
  };
}

function recommendTools(user) {
  return tools
    .map(tool => scoreTool(tool, user))
    .sort((a, b) => b.score - a.score);
}

function displayResults(results) {
  const container = document.getElementById("results");
  container.innerHTML = "";

  results.forEach((tool, index) => {
    const card = document.createElement("article");
    card.className = "tool";

    card.innerHTML = `
      <h2>${index + 1}. ${tool.name}</h2>
      <p class="score">درجة التوافق: ${tool.score}/100</p>
      <p>السعر: ${tool.price === 0 ? "مجاني" : "$" + tool.price + " شهريًا"}</p>
      <p>لماذا نرشحها؟</p>
      <ul>
        ${tool.reasons.map(reason => `<li>${reason}</li>`).join("")}
      </ul>
      <a href="${tool.url}" target="_blank" rel="noopener">زيارة الأداة</a>
    `;

    container.appendChild(card);
  });
}

document.getElementById("recommendButton").addEventListener("click", () => {
  const user = {
    goal: document.getElementById("goal").value,
    budget: Number(document.getElementById("budget").value),
    experience: document.getElementById("experience").value
  };

  displayResults(recommendTools(user));
});
