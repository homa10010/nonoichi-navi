// 全体の流れ（データの読み込み・現在地・画面の切り替え）

let shops = []; // 位置が分かる店
let vegetables = []; // 野菜
let currentPos = null; // 現在地 { lat, lng }

// ---------- データの読み込み ----------

// JSON ファイルを1つ読み込む
const fetchJSON = async (file) => {
  const res = await fetch(file);
  return await res.json();
};

const loadData = async () => {
  const prefData = await fetchJSON("data/tyokubai.json"); // 県のデータ
  const ownData = await fetchJSON("data/shops.json"); // 自分たちで見に行った店
  const vegData = await fetchJSON("data/vegetables.json");

  // 2つの店のデータをつなげて Shop クラスにし、位置が分かる店だけ残す
  shops = prefData.shops
    .concat(ownData.shops)
    .map((data) => new Shop(data))
    .filter((shop) => shop.hasLocation());
  vegetables = vegData.vegetables;

  document.getElementById("credit").textContent = prefData.credit;
};

// ---------- 現在地 ----------

// 現在地を取る。取れないときは野々市市役所の位置にする
const getPosition = () => {
  return new Promise((resolve) => {
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude });
      },
      () => {
        document.getElementById("pos-message").textContent =
          "現在地を取得できなかったため、野々市市役所からの距離です";
        resolve(DEFAULT_POS);
      },
      { timeout: 10000 } // 10秒待っても取れなければあきらめる
    );
  });
};

// ---------- 画面の切り替え ----------

const screenHistory = []; // 通ってきた画面（戻るときに使う）
let currentScreen = "screen-home";

// id の画面だけを見せる
const showScreen = (id) => {
  document.getElementById(currentScreen).classList.remove("active");
  document.getElementById(id).classList.add("active");
  currentScreen = id;
  window.scrollTo(0, 0);

  // 下のタブの色を変える
  if (id === "screen-home" || id === "screen-near") {
    document.getElementById("tab-home").classList.toggle("active", id === "screen-home");
    document.getElementById("tab-near").classList.toggle("active", id === "screen-near");
  }
  // 地図は画面が見えているときに表示する
  if (id === "screen-near") {
    showMap();
  }
};

// 今の画面とスクロール位置を覚えてから次の画面へ進む
const goScreen = (id) => {
  screenHistory.push({ id: currentScreen, scroll: window.scrollY });
  showScreen(id);
};

// 1つ前の画面へ戻る
const goBack = () => {
  const prev = screenHistory.pop() || { id: "screen-home", scroll: 0 };
  showScreen(prev.id);
  window.scrollTo(0, prev.scroll);
};

document.querySelectorAll(".back").forEach((button) => {
  button.addEventListener("click", goBack);
});
document.getElementById("tab-home").addEventListener("click", () => {
  screenHistory.length = 0;
  showScreen("screen-home");
});
document.getElementById("tab-near").addEventListener("click", () => {
  screenHistory.length = 0;
  showScreen("screen-near");
});
document.getElementById("near-more").addEventListener("click", () => {
  goScreen("screen-near");
});

// ---------- はじめに動かす ----------

const start = async () => {
  try {
    await loadData();
  } catch (error) {
    document.getElementById("load-error").textContent =
      "データを読み込めませんでした。ページを再読み込みしてください";
    console.log(error);
    return;
  }
  showVegList(); // 野菜は現在地を待たずに出す
  showPhotoCredits();
  currentPos = await getPosition();
  showHomeShops();
  showNearList();
};
start();
