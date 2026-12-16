const categories = {
  method: ["국물 요리", "튀김 요리", "구이 요리", "볶음 요리", "기타 요리"],
  cuisine: ["한식", "중식", "일식", "양식", "동남아 음식"]
};
const groups = [
  ["한식", "국물 요리", ["김치찌개", "된장찌개", "순두부찌개", "설렁탕"]],
  ["한식", "구이 요리", ["삼겹살", "고등어구이", "떡갈비"]],
  ["한식", "볶음 요리", ["제육볶음", "오징어볶음", "김치볶음밥"]],
  ["한식", "기타 요리", ["비빔밥", "김밥", "냉면"]],
  ["중식", "국물 요리", ["짬뽕", "마라탕"]],
  ["중식", "튀김 요리", ["탕수육", "깐풍기"]],
  ["중식", "볶음 요리", ["마파두부", "중식 볶음밥"]],
  ["중식", "기타 요리", ["짜장면"]],
  ["일식", "국물 요리", ["라멘", "우동"]],
  ["일식", "튀김 요리", ["돈가스", "새우튀김"]],
  ["일식", "기타 요리", ["초밥", "메밀소바"]],
  ["양식", "구이 요리", ["스테이크", "페퍼로니 피자"]],
  ["양식", "튀김 요리", ["피시 앤 칩스"]],
  ["양식", "기타 요리", ["크림 파스타", "치킨 샌드위치"]],
  ["동남아 음식", "국물 요리", ["쌀국수", "똠얌꿍"]],
  ["동남아 음식", "볶음 요리", ["팟타이", "나시고렝"]]
];

const defaultMenus = groups.flatMap(([cuisine, method, names]) =>
  names.map(name => ({ name, method, cuisine }))
);
const storageKey = "study-planner-items";
const menus = loadMenus();

function loadMenus() {
  // 저장된 목록을 읽을 수 없으면 기본 메뉴로 시작한다.
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    if (Array.isArray(saved) && saved.every(menu =>
      menu && typeof menu.name === "string" &&
      categories.method.includes(menu.method) &&
      categories.cuisine.includes(menu.cuisine)
    )) {
      return saved;
    }
  } catch {
    // 저장소에 접근할 수 없어도 메뉴 추천은 계속 사용할 수 있다.
  }
  return defaultMenus;
}

function saveMenus() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(menus));
  } catch {
    // 저장소에 접근할 수 없어도 현재 화면에서 메뉴를 관리한다.
  }
}

const byId = id => document.getElementById(id);
const filters = byId("filters");
const result = byId("result");
const resultLabel = byId("result-label");
const menuList = byId("menu-list");
let selectedCategory = "전체";

function addFilterGroup(label, values) {
  const group = document.createElement("fieldset");
  const legend = document.createElement("legend");
  const chips = document.createElement("div");
  legend.textContent = label;
  chips.className = "chips";
  group.append(legend, chips);
  values.forEach(value => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "chip";
    button.textContent = value;
    button.setAttribute("aria-pressed", String(value === selectedCategory));
    button.addEventListener("click", () => {
      selectedCategory = value;
      filters.querySelectorAll(".chip").forEach(chip => {
        chip.setAttribute("aria-pressed", String(chip === button));
      });
      resetResult();
    });
    chips.append(button);
  });
  filters.append(group);
}

function resetResult() {
  resultLabel.textContent = "추천 메뉴";
  result.textContent = "추천 버튼을 눌러 주세요.";
}

function recommend() {
  const candidates = menus.filter(menu =>
    selectedCategory === "전체" ||
    menu.method === selectedCategory ||
    menu.cuisine === selectedCategory
  );
  resultLabel.textContent = selectedCategory === "전체" ? "추천 메뉴" : selectedCategory + " 추천";
  if (candidates.length === 0) {
    result.textContent = "이 카테고리에 등록된 메뉴가 없어요.";
    return;
  }
  // 후보마다 같은 길이의 구간을 배정하고 직전 메뉴도 그대로 둔다.
  const index = Math.floor(Math.random() * candidates.length);
  result.textContent = candidates[index].name;
}

function renderMenus() {
  byId("count").textContent = `(${menus.length}개)`;
  menuList.replaceChildren();
  menus.forEach(menu => {
    const item = document.createElement("li");
    const details = document.createElement("div");
    const name = document.createElement("strong");
    const category = document.createElement("small");
    const remove = document.createElement("button");
    name.textContent = menu.name;
    category.textContent = `${menu.method} · ${menu.cuisine}`;
    remove.className = "danger";
    remove.type = "button";
    remove.textContent = "삭제";
    remove.setAttribute("aria-label", `${menu.name} 삭제`);
    remove.addEventListener("click", () => {
      // 이름이 같아도 이 버튼에 연결된 메뉴만 지운다.
      const index = menus.indexOf(menu);
      menus.splice(index, 1);
      saveMenus();
      renderMenus();
      const next = menuList.children[Math.min(index, menus.length - 1)];
      (next?.querySelector("button") ?? byId("name")).focus();
    });
    details.append(name, category);
    item.append(details, remove);
    menuList.append(item);
  });
}

function showManagement(open) {
  byId("home").hidden = open;
  byId("management").hidden = !open;
  byId(open ? "management-title" : "home-title").focus();
}

addFilterGroup("카테고리", ["전체"]);
addFilterGroup("조리 방식", categories.method);
addFilterGroup("음식 문화권", categories.cuisine);
Object.entries(categories).forEach(([id, values]) => {
  values.forEach(value => byId(id).add(new Option(value, value)));
});

byId("recommend").addEventListener("click", recommend);
byId("repeat").addEventListener("click", recommend);
byId("manage").addEventListener("click", () => showManagement(true));
byId("back").addEventListener("click", () => {
  resetResult();
  showManagement(false);
});
byId("menu-form").addEventListener("submit", event => {
  event.preventDefault();
  const nameInput = byId("name");
  const nameError = byId("name-error");
  // 앞뒤 공백을 무시하고 음식 이름이 비었는지 확인한다.
  if (nameInput.value.trim() === "") {
    nameError.textContent = "음식 이름을 입력해 주세요.";
    nameInput.setAttribute("aria-invalid", "true");
    nameInput.focus();
    return;
  }
  nameError.textContent = "";
  nameInput.removeAttribute("aria-invalid");
  menus.push({
    name: byId("name").value,
    method: byId("method").value,
    cuisine: byId("cuisine").value
  });
  saveMenus();
  renderMenus();
  byId("name").value = "";
  byId("name").focus();
});
renderMenus();
