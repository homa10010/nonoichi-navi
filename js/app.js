// 全体の流れ（データの読み込みと画面切り替え）

// 読み込んだデータ
let shops = []; // 県のデータと自分たちの店をまとめた全部の店
let shopsWithLocation = []; // 地図と近い順に使う店（lat・lng がある店だけ）
let vegetables = []; // 名前が入っている野菜だけ
let credit = ""; // 県のデータの出典

// JSON ファイルを1つ読み込む
const fetchJSON = async (file) => {
  const res = await fetch(file);
  return await res.json();
};

// 3つの JSON をまとめて読み込む
const loadData = async () => {
  try {
    const [tyokubaiData, shopsData, vegData] = await Promise.all([
      fetchJSON("data/tyokubai.json"),
      fetchJSON("data/shops.json"),
      fetchJSON("data/vegetables.json"),
    ]);

    // 県のデータと自分たちの店を1つの配列にして、Shop クラスにする
    shops = [];
    tyokubaiData.shops.concat(shopsData.shops).forEach((data) => {
      shops.push(new Shop(data));
    });
    shopsWithLocation = shops.filter((shop) => shop.hasLocation());
    vegetables = vegData.vegetables.filter((veg) => veg.name !== "");

    // 出典を画面の一番下に出す
    credit = tyokubaiData.credit;
    document.getElementById("credit").textContent = credit;

    // 確認用
    console.log(`店の数：${shops.length}（地図・近い順に出せる店：${shopsWithLocation.length}）`);
    console.log(`野菜の数：${vegetables.length}`);
  } catch (error) {
    // 読み込めなかったことを画面に出す
    const message = document.getElementById("load-error");
    message.textContent = "データを読み込めませんでした。ページを再読み込みしてください";
    message.classList.add("show");
    console.error(error);
  }
};

// 今見ている画面とタブ、戻るときのために通ってきた画面
let currentScreen = "screen-home";
let currentTab = "tab-home";
const screenHistory = [];

// id の画面だけ見せて、一番上までスクロールする
const showScreen = (id) => {
  document.querySelectorAll(".screen").forEach((screen) => {
    screen.classList.remove("active");
  });
  document.getElementById(id).classList.add("active");
  currentScreen = id;
  // 「近く」は開くたびに作り直す（営業中の判定とお気に入りを新しくする。地図も更新される）
  if (id === "screen-near" && currentPos !== null) {
    showNearList();
  }
  // ホームの「近くの直売所」も開くたびに営業中を判定し直す
  if (id === "screen-home" && currentPos !== null) {
    showHomeNearList();
  }
  // メモは開くたびにお店の選択肢とこれまでのメモを作り直す（memo.js）
  if (id === "screen-memo") {
    openMemoScreen();
  }
  window.scrollTo(0, 0);
};

// 下のタブの見た目を変える
const selectTab = (tabId) => {
  document.querySelectorAll(".tab").forEach((tab) => {
    tab.classList.remove("active");
  });
  document.getElementById(tabId).classList.add("active");
  currentTab = tabId;
};

// 前の画面とタブとスクロール位置を覚えてから進む
const goScreen = (id) => {
  screenHistory.push({ screen: currentScreen, tab: currentTab, scroll: window.scrollY });
  showScreen(id);
};

// 下のタブ：履歴を消してその画面へ
const setTab = (tabId, screenId) => {
  document.getElementById(tabId).addEventListener("click", () => {
    screenHistory.length = 0;
    selectTab(tabId);
    showScreen(screenId);
  });
};
setTab("tab-home", "screen-home");
setTab("tab-near", "screen-near");
setTab("tab-memo", "screen-memo");

// 「＜」：直前の画面へ戻る。履歴が無いときはホームへ
document.querySelectorAll(".back").forEach((button) => {
  button.addEventListener("click", () => {
    if (screenHistory.length > 0) {
      const prev = screenHistory.pop();
      selectTab(prev.tab);
      showScreen(prev.screen);
      window.scrollTo(0, prev.scroll); // 戻ったら前に見ていた位置へ
    } else {
      selectTab("tab-home");
      showScreen("screen-home");
    }
  });
});

// 「メモを書く」と「近い順にすべて見る」はタブも切り替える
// 「メモを書く」は今見ている店を選んだ状態でメモ画面を開く
document.querySelector(".to-memo").addEventListener("click", () => {
  if (selectedShop !== null) {
    memoShopId = selectedShop.id;
  }
  selectTab("tab-memo");
  goScreen("screen-memo");
});
document.getElementById("near-more").addEventListener("click", () => {
  selectTab("tab-near");
  goScreen("screen-near");
});

// ---------- 現在地 ----------

let currentPos = null; // { lat, lng, isDefault }（isDefault が true なら市役所付近）

// 現在地を取る。取れないとき（非対応・拒否・タイムアウト）は null
const getPosition = () => {
  return new Promise((resolve) => {
    if (!navigator.geolocation) {
      resolve(null);
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      () => resolve(null),
      { timeout: 10000 } // 10秒で取れなければあきらめる
    );
  });
};

// 現在地を決めて、画面の文を変える
const setCurrentPos = async () => {
  const pos = await getPosition();
  if (pos !== null) {
    currentPos = { lat: pos.lat, lng: pos.lng, isDefault: false };
  } else {
    currentPos = { lat: DEFAULT_POS.lat, lng: DEFAULT_POS.lng, isDefault: true };
    const message = document.getElementById("pos-message");
    message.textContent = "現在地を取得できなかったため、野々市市役所からの距離です";
    message.classList.add("show");
  }
};

// 日時を「12/8（火）13:00」の形にする
const formatDate = (date) => {
  const days = ["日", "月", "火", "水", "木", "金", "土"];
  const min = date.getMinutes();
  const minText = min < 10 ? `0${min}` : `${min}`;
  return `${date.getMonth() + 1}/${date.getDate()}（${days[date.getDay()]}）${date.getHours()}:${minText}`;
};

// ---------- 近い順の一覧 ----------

let nearFilter = "すべて"; // 「すべて」「直売所」「スーパー」
let onlyFavorites = loadOnlyFavorites(); // true ならお気に入りの店だけ（前回の選択を localStorage から読む）
if (onlyFavorites) {
  document.getElementById("filter-fav").classList.add("selected");
}
let nearList = []; // 今の一覧（{ shop, km } の配列。地図の番号にも使う）
let nearDate = null; // 今の一覧で営業中を判定した時刻

// 地図を一覧に合わせる（地図は「近く」画面が見えているときだけ作る・更新する）
const refreshMap = () => {
  if (currentScreen === "screen-near" && currentPos !== null && nearDate !== null) {
    showMapShops(currentPos, nearList, nearDate);
  }
};

// 現在地から近い順に並べた { shop, km } の配列
//   useFilters：true なら「近く」画面の絞り込み（種類・お気に入り）を使う。ホームは false で全部の店
const getSortedShops = (useFilters) => {
  const favorites = loadFavorites(); // localStorage は1回だけ読む
  const list = [];
  shopsWithLocation.forEach((shop) => {
    const typeOk = !useFilters || nearFilter === "すべて" || shop.type === nearFilter;
    const favOk = !useFilters || !onlyFavorites || favorites.includes(shop.id);
    if (typeOk && favOk) {
      list.push({ shop: shop, km: shop.distanceKm(currentPos.lat, currentPos.lng) });
    }
  });
  list.sort((a, b) => a.km - b.km);
  return list;
};

// 距離を「2.4km」の形にする（1.0 も「1.0km」と小数1けたで出す）
const formatKm = (km) => {
  const tenths = Math.round(km * 10); // 0.1km 単位の数（例 2.43 → 24）
  return `${Math.floor(tenths / 10)}.${tenths % 10}km`;
};

// 「営業中　17:00まで」の行を作る
const makeStatusLine = (shop, date) => {
  const status = shop.getStatus(date);
  const line = document.createElement("p");
  line.classList.add("row-sub");
  const label = document.createElement("span");
  label.classList.add("status", status.state);
  label.textContent = status.label;
  const text = document.createElement("span");
  text.textContent = status.text;
  line.appendChild(label);
  line.appendChild(text);
  return line;
};

// 一覧の1行を作る
const makeNearRow = (number, shop, km, date) => {
  const li = document.createElement("li");
  li.classList.add("row", "row-top");

  const num = document.createElement("span");
  num.classList.add("num");
  num.textContent = number;

  const text = document.createElement("div");
  text.classList.add("row-text");
  const title = document.createElement("p");
  title.classList.add("row-title");
  title.textContent = shop.name;
  const address = document.createElement("p");
  address.classList.add("row-sub");
  address.textContent = shop.address;
  text.appendChild(title);
  text.appendChild(address);
  text.appendChild(makeStatusLine(shop, date));

  const distance = document.createElement("span");
  distance.classList.add("distance");
  distance.textContent = formatKm(km);

  li.appendChild(num);
  li.appendChild(text);
  li.appendChild(distance);

  // 押すと店の紹介へ
  li.addEventListener("click", () => {
    openShop(shop);
  });
  return li;
};

// 「近く」画面の一覧を作り直す
const showNearList = () => {
  const now = new Date(); // 一覧の全部の店を同じ時刻で判定する
  const placeName = currentPos.isDefault ? "野々市市役所付近" : "現在地付近";
  document.getElementById("near-info").textContent = `${placeName}　${formatDate(now)}`;

  const ul = document.getElementById("near-all-list");
  ul.innerHTML = ""; // 前の一覧を消す

  const list = getSortedShops(true);
  nearList = list;
  nearDate = now;
  refreshMap(); // 地図のマーカーも同じ並びで置き直す（店が0件ならマーカーも消える）

  if (list.length === 0) {
    const li = document.createElement("li");
    li.classList.add("empty-note");
    if (onlyFavorites) {
      li.textContent = "お気に入りの店はありません。店の画面の「お気に入りに追加」で登録できます";
    } else if (nearFilter === "スーパー") {
      li.textContent = "スーパーは取材してから追加します";
    } else {
      li.textContent = "表示できる店がありません";
    }
    ul.appendChild(li);
    return;
  }
  list.forEach((item, i) => {
    ul.appendChild(makeNearRow(i + 1, item.shop, item.km, now));
  });
};

// すべて／直売所／スーパー の切り替え
const setFilterButton = (buttonId, type) => {
  document.getElementById(buttonId).addEventListener("click", () => {
    document.querySelectorAll(".segment-btn").forEach((button) => {
      button.classList.remove("selected");
    });
    document.getElementById(buttonId).classList.add("selected");
    nearFilter = type;
    if (currentPos !== null) {
      showNearList();
    }
  });
};
setFilterButton("filter-all", "すべて");
setFilterButton("filter-direct", "直売所");
setFilterButton("filter-super", "スーパー");

// お気に入りだけ表示（押すたびに切り替え。すべて／直売所／スーパーと組み合わせて使える）
document.getElementById("filter-fav").addEventListener("click", () => {
  onlyFavorites = !onlyFavorites;
  saveOnlyFavorites(onlyFavorites); // 次に開いたときも同じにする
  document.getElementById("filter-fav").classList.toggle("selected");
  if (currentPos !== null) {
    showNearList();
  }
});

// ---------- 店の紹介（画面3） ----------

let selectedShop = null; // 今見ている店（メモ画面などで使う）

// 文字を入れた要素を作る
const makeText = (tag, className, text) => {
  const el = document.createElement(tag);
  if (className !== "") {
    el.classList.add(className);
  }
  el.textContent = text;
  return el;
};

// a タグのリンク先を入れる。URL が空ならボタンごと隠す
const setLinkButton = (id, url) => {
  const a = document.getElementById(id);
  if (url) {
    a.href = url;
    a.classList.remove("is-hidden");
  } else {
    a.classList.add("is-hidden");
  }
};

// 地図アプリ（Google マップ）で、現在地から店までの経路を開く URL
// 現在地が取れなかったとき（市役所付近）は出発地を書かない。地図アプリが本当の現在地を使う
const makeRouteUrl = (shop) => {
  let url = `https://www.google.com/maps/dir/?api=1&destination=${shop.lat},${shop.lng}`;
  if (currentPos !== null && !currentPos.isDefault) {
    url += `&origin=${currentPos.lat},${currentPos.lng}`;
  }
  return url;
};

// 店の紹介画面に shop の情報を入れて開く
const openShop = (shop) => {
  selectedShop = shop;
  const now = new Date();

  document.getElementById("shop-type").textContent = shop.type;

  // 写真（自分たちで撮った写真があるときだけ）
  const photoBox = document.getElementById("shop-photo-box");
  if (shop.photo !== "") {
    document.getElementById("shop-photo").src = shop.photo;
    document.getElementById("shop-photo").alt = shop.name;
    photoBox.classList.remove("is-hidden");
  } else {
    photoBox.classList.add("is-hidden");
  }

  // 店名と「営業中　17:00まで　2.9km」
  document.getElementById("shop-name").textContent = shop.name;
  const status = shop.getStatus(now);
  const statusLine = document.getElementById("shop-status");
  statusLine.innerHTML = "";
  const label = makeText("span", "status", status.label);
  label.classList.add(status.state);
  statusLine.appendChild(label);
  statusLine.appendChild(makeText("span", "", status.text));
  if (currentPos !== null && shop.hasLocation()) {
    statusLine.appendChild(makeText("span", "", `　${formatKm(shop.distanceKm(currentPos.lat, currentPos.lng))}`));
  }

  // 営業時間。open か close が無いときは「営業時間を確認してください」と hoursText
  const hours = document.getElementById("shop-hours");
  hours.innerHTML = "";
  if (shop.open === null || shop.close === null) {
    hours.appendChild(makeText("div", "hours-check", "営業時間を確認してください"));
  }
  hours.appendChild(makeText("div", "", shop.hoursText));

  document.getElementById("shop-closed").textContent = shop.closedText !== "" ? shop.closedText : "情報なし";
  document.getElementById("shop-address").textContent = shop.address;

  // 電話（番号が読み取れたら tel: リンクにする）
  const tel = document.getElementById("shop-tel");
  tel.innerHTML = "";
  if (shop.telNumber() !== "") {
    const a = makeText("a", "tel", shop.tel);
    a.href = `tel:${shop.telNumber()}`;
    tel.appendChild(a);
  } else {
    tel.textContent = shop.tel;
  }

  document.getElementById("shop-parking").textContent = shop.parkingText();

  // この店で買える野菜（items の id を vegetables.json の名前にする）
  const vegList = document.getElementById("shop-veg-list");
  vegList.innerHTML = "";
  shop.items.forEach((id) => {
    const found = vegetables.filter((veg) => veg.id === id);
    if (found.length > 0) {
      vegList.appendChild(makeVegRow(found[0], now.getMonth() + 1, false));
    }
  });
  if (vegList.children.length === 0) {
    vegList.appendChild(makeText("li", "empty-note", "この店の野菜の情報はまだありません"));
  }

  // お店の紹介と、確認した年月
  const intro = shop.intro !== "" && shop.intro !== "―" ? shop.intro : "紹介文はありません";
  document.getElementById("shop-intro").textContent = intro;
  const checked = document.getElementById("shop-checked");
  if (shop.checkedAt !== "") {
    checked.textContent = `${shop.checkedText()}に確認した情報です。出かける前にお店に確かめてください。`;
    checked.classList.remove("is-hidden");
  } else {
    checked.classList.add("is-hidden");
  }

  // ボタン（道順は緯度経度がある店だけ。SNS は URL があるものだけ）
  setLinkButton("shop-route", shop.hasLocation() ? makeRouteUrl(shop) : "");
  setLinkButton("shop-site", shop.sns.site);
  setLinkButton("shop-instagram", shop.sns.instagram);
  showFavButton(isFavorite(shop.id));

  goScreen("screen-shop");
};

// お気に入りボタンの文字と見た目を変える
const showFavButton = (on) => {
  const button = document.getElementById("shop-fav");
  if (on) {
    button.textContent = "お気に入りから外す";
    button.classList.add("fav-on");
  } else {
    button.textContent = "お気に入りに追加";
    button.classList.remove("fav-on");
  }
};

// お気に入りに追加 ⇔ 外す
document.getElementById("shop-fav").addEventListener("click", () => {
  if (selectedShop !== null) {
    showFavButton(toggleFavorite(selectedShop.id));
  }
});

// id から店を探して開く（地図のポップアップから使う）
const openShopById = (id) => {
  const found = shops.filter((shop) => shop.id === id);
  if (found.length > 0) {
    openShop(found[0]);
  }
};

// ---------- 野菜（ホームの一覧・検索・野菜の紹介） ----------

const HOME_VEG_COUNT = 4; // ホームに最初に出す「今月が旬の野菜」の数
let showAllSeasonVeg = false; // 「すべて見る」を押したら true

// 野菜の1行（写真・名前・分類・小さい旬の帯）。押すと野菜の紹介へ
//   withPhoto：true なら左に写真を出す（ホーム）。店の紹介の中では出さない
const makeVegRow = (veg, month, withPhoto) => {
  const li = document.createElement("li");
  li.classList.add("row");

  if (withPhoto) {
    const photo = document.createElement("div");
    photo.classList.add("photo");
    if (veg.photo !== "") {
      const img = document.createElement("img");
      img.src = veg.photo;
      img.alt = veg.name;
      photo.appendChild(img);
    } else {
      photo.textContent = "写真";
    }
    li.appendChild(photo);
  }

  const text = document.createElement("div");
  text.classList.add("row-text");
  text.appendChild(makeText("p", "row-title", veg.name));
  text.appendChild(makeText("p", "row-sub", veg.category));
  li.appendChild(text);

  // 小さい旬の帯（CSS は 132×14。2倍の大きさで描いてくっきりさせる）
  const bar = document.createElement("canvas");
  bar.classList.add("season-bar");
  bar.width = 264;
  bar.height = 28;
  drawSeasonBar(bar, veg.season, month, false);
  li.appendChild(bar);

  li.appendChild(makeText("span", "arrow", "＞"));
  li.addEventListener("click", () => {
    openVeg(veg);
  });
  return li;
};

// ホームの野菜一覧を作る。検索欄が空なら「今月が旬の野菜」、文字があれば検索結果
const showHomeVegList = () => {
  const month = new Date().getMonth() + 1; // getMonth() は 0〜11 なので +1
  const word = document.getElementById("search-input").value.trim();
  const title = document.getElementById("season-title");
  const more = document.getElementById("veg-more");
  const ul = document.getElementById("veg-list");
  ul.innerHTML = "";

  let list = [];
  if (word === "") {
    // 今の月が season に入っている野菜
    list = vegetables.filter((veg) => veg.season.includes(month));
    title.textContent = `${month}月が旬の野菜`;
    if (list.length <= HOME_VEG_COUNT) {
      more.classList.add("is-hidden"); // 4品目以下なら切り替えはいらない
    } else if (showAllSeasonVeg) {
      more.textContent = `${HOME_VEG_COUNT}品目だけの表示に戻す`;
      more.classList.remove("is-hidden");
    } else {
      more.textContent = `${month}月が旬の野菜をすべて見る（${list.length}品目）`;
      more.classList.remove("is-hidden");
      list = list.slice(0, HOME_VEG_COUNT);
    }
  } else {
    // name か kana に入力した文字が入っている野菜
    list = vegetables.filter((veg) => veg.name.includes(word) || veg.kana.includes(word));
    title.textContent = `「${word}」の検索結果`;
    more.classList.add("is-hidden");
  }

  if (list.length === 0) {
    const message = word === "" ? "今月が旬の野菜はありません" : "見つかりませんでした";
    ul.appendChild(makeText("li", "empty-note", message));
    return;
  }
  list.forEach((veg) => {
    ul.appendChild(makeVegRow(veg, month, true));
  });
};

// 検索欄に入力するたびに一覧を作り直す
document.getElementById("search-input").addEventListener("input", () => {
  showHomeVegList();
});

// 「すべて見る」と「戻す」：押すたびに切り替える
document.getElementById("veg-more").addEventListener("click", () => {
  showAllSeasonVeg = !showAllSeasonVeg;
  showHomeVegList();
});

// 店の1行（店名・営業中か・距離）。押すと店の紹介へ。ホームの「近くの直売所」と「この野菜を買える店」で使う
const makeShopRow = (shop, date) => {
  const li = document.createElement("li");
  li.classList.add("row");
  const text = document.createElement("div");
  text.classList.add("row-text");
  text.appendChild(makeText("p", "row-title", shop.name));
  text.appendChild(makeStatusLine(shop, date));
  li.appendChild(text);
  if (currentPos !== null && shop.hasLocation()) {
    li.appendChild(makeText("span", "distance", formatKm(shop.distanceKm(currentPos.lat, currentPos.lng))));
  }
  li.appendChild(makeText("span", "arrow", "＞"));
  li.addEventListener("click", () => {
    openShop(shop);
  });
  return li;
};

// 野菜の紹介画面に veg の情報を入れて開く
const openVeg = (veg) => {
  const now = new Date();
  const month = now.getMonth() + 1;

  // 写真（自分たちで撮った写真があるときだけ）
  const photoBox = document.getElementById("veg-photo-box");
  if (veg.photo !== "") {
    document.getElementById("veg-photo").src = veg.photo;
    document.getElementById("veg-photo").alt = veg.name;
    photoBox.classList.remove("is-hidden");
  } else {
    photoBox.classList.add("is-hidden");
  }

  document.getElementById("veg-name").textContent = veg.name;
  document.getElementById("veg-sub").textContent = `${veg.category}／産地：${veg.area}`;
  document.getElementById("veg-description").textContent = veg.description;

  // 旬カレンダー（大きい12マス。下に月の数字）
  document.getElementById("veg-month-note").textContent = `${month}月は枠で表示`;
  drawSeasonBar(document.getElementById("veg-calendar"), veg.season, month, true);
  document.getElementById("veg-season-text").textContent = veg.seasonText;

  document.getElementById("veg-how").textContent = veg.howToEat;

  // この野菜を買える店（items にこの野菜の id がある店）。現在地があれば近い順
  const list = shops.filter((shop) => shop.items.includes(veg.id));
  if (currentPos !== null) {
    const km = (shop) => (shop.hasLocation() ? shop.distanceKm(currentPos.lat, currentPos.lng) : 9999);
    list.sort((a, b) => km(a) - km(b));
  }
  const shopList = document.getElementById("veg-shop-list");
  shopList.innerHTML = "";
  if (list.length === 0) {
    shopList.appendChild(makeText("li", "empty-note", "取材中です"));
  }
  list.forEach((shop) => {
    shopList.appendChild(makeShopRow(shop, now));
  });

  // 出典（1件ずつ）
  const sourceList = document.getElementById("veg-source");
  sourceList.innerHTML = "";
  veg.source.forEach((text) => {
    sourceList.appendChild(makeText("li", "", text));
  });

  goScreen("screen-veg");
};

// ---------- ホームの「近くの直売所」 ----------

const HOME_SHOP_COUNT = 3; // ホームに出す店の数

// 全部の店から近い順に3件（「近く」画面の絞り込みは使わない）
const showHomeNearList = () => {
  const now = new Date();
  document.getElementById("now-time").textContent = formatDate(now);
  const ul = document.getElementById("near-list");
  ul.innerHTML = "";
  getSortedShops(false)
    .slice(0, HOME_SHOP_COUNT)
    .forEach((item) => {
      ul.appendChild(makeShopRow(item.shop, now));
    });
};

// ---------- はじめに動かす ----------

const start = async () => {
  await loadData();
  showHomeVegList(); // 野菜は現在地を待たずに出す
  await setCurrentPos();
  showHomeNearList();
  showNearList();
};
start();
