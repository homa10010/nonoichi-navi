// 一覧（ホームの野菜と店、「近く」画面の店）

const HOME_VEG_COUNT = 4; // ホームに出す旬の野菜の数
const HOME_SHOP_COUNT = 3; // ホームに出す店の数

// 文字を入れた要素を作る
const makeText = (tag, className, text) => {
  const el = document.createElement(tag);
  el.className = className;
  el.textContent = text;
  return el;
};

// ---------- 野菜 ----------

// 今の月（getMonth() は 0〜11 なので +1）
const getThisMonth = () => new Date().getMonth() + 1;

// 今月が旬の野菜
const getSeasonVeg = () => {
  return vegetables.filter((veg) => veg.season.includes(getThisMonth()));
};

// 野菜の1行を作る。押すと野菜の画面へ
const makeVegRow = (veg) => {
  const li = makeText("li", "row", "");

  const img = document.createElement("img");
  img.className = "photo";
  img.src = veg.photo;
  img.alt = veg.name;
  li.appendChild(img);

  const text = makeText("div", "row-text", "");
  text.appendChild(makeText("p", "row-title", veg.name));
  text.appendChild(makeText("p", "row-sub", veg.category));
  li.appendChild(text);

  // 旬の帯（表示の2倍の大きさで描いてくっきりさせる）
  const bar = document.createElement("canvas");
  bar.className = "season-bar";
  bar.width = 264;
  bar.height = 28;
  drawSeasonBar(bar, veg.season, getThisMonth(), false);
  li.appendChild(bar);

  li.addEventListener("click", () => openVeg(veg));
  return li;
};

let showAllVeg = false; // 「すべて見る」を押したら true

// ホームの野菜の一覧。検索欄が空なら今月が旬の野菜、文字があれば検索結果
const showVegList = () => {
  const word = document.getElementById("search-input").value.trim();
  const title = document.getElementById("season-title");
  const more = document.getElementById("veg-more");
  const ul = document.getElementById("veg-list");
  ul.innerHTML = "";

  let list = [];
  if (word === "") {
    list = getSeasonVeg();
    title.textContent = `${getThisMonth()}月が旬の野菜`;
    more.textContent = `すべて見る（${list.length}品目）`;
    more.classList.toggle("is-hidden", showAllVeg || list.length <= HOME_VEG_COUNT);
    if (!showAllVeg) {
      list = list.slice(0, HOME_VEG_COUNT);
    }
  } else {
    // 名前かひらがなに、入力した文字が入っている野菜
    list = vegetables.filter((veg) => veg.name.includes(word) || veg.kana.includes(word));
    title.textContent = `「${word}」の検索結果`;
    more.classList.add("is-hidden");
  }

  list.forEach((veg) => ul.appendChild(makeVegRow(veg)));
  if (list.length === 0) {
    ul.appendChild(makeText("li", "empty-note", "見つかりませんでした"));
  }
};

document.getElementById("search-input").addEventListener("input", showVegList);
document.getElementById("veg-more").addEventListener("click", () => {
  showAllVeg = true;
  showVegList();
});

// 写真の作者とライセンスを el に書く
const writePhotoCredit = (el, veg) => {
  el.textContent = `写真（${veg.name}）：${veg.photoCredit} `;
  if (veg.photoLicenseUrl) {
    const link = makeText("a", "", "ライセンス");
    link.href = veg.photoLicenseUrl;
    link.target = "_blank";
    el.appendChild(link);
  }
};

// 画面の一番下に写真の作者を並べる
const showPhotoCredits = () => {
  vegetables
    .filter((veg) => veg.photoCredit)
    .forEach((veg) => {
      const li = document.createElement("li");
      writePhotoCredit(li, veg);
      document.getElementById("photo-credits").appendChild(li);
    });
};

// ---------- 店 ----------

// 距離を「2.4km」の形にする
const getKmText = (shop) => {
  return `${shop.distanceKm(currentPos.lat, currentPos.lng).toFixed(1)}km`;
};

// 店の配列を近い順に並べる
const sortByDistance = (list) => {
  const km = (shop) => shop.distanceKm(currentPos.lat, currentPos.lng);
  return list.slice().sort((a, b) => km(a) - km(b)); // slice() でコピーして元の配列を変えない
};

// 店の1行を作る。押すと店の画面へ
const makeShopRow = (shop) => {
  const li = makeText("li", "row", "");

  const text = makeText("div", "row-text", "");
  text.appendChild(makeText("p", "row-title", shop.name));
  text.appendChild(makeText("p", "row-sub", `${shop.type}　${shop.address}`));
  text.appendChild(makeText("p", "row-sub", `営業時間　${shop.hoursText}`));
  li.appendChild(text);

  li.appendChild(makeText("span", "distance", getKmText(shop)));
  li.addEventListener("click", () => openShop(shop));
  return li;
};

// ホームの「近くのお店」
const showHomeShops = () => {
  const ul = document.getElementById("near-list");
  ul.innerHTML = "";
  sortByDistance(shops)
    .slice(0, HOME_SHOP_COUNT)
    .forEach((shop) => ul.appendChild(makeShopRow(shop)));
};

let nearType = "すべて"; // 「すべて」「直売所」「スーパー」
let nearShops = []; // 「近く」画面に出している店（地図でも使う）

// 「近く」画面の一覧。先頭に近い順の番号を付ける
const showNearList = () => {
  const list = shops.filter((shop) => nearType === "すべて" || shop.type === nearType);
  nearShops = sortByDistance(list);

  const ul = document.getElementById("near-all-list");
  ul.innerHTML = "";
  nearShops.forEach((shop, i) => {
    const li = makeShopRow(shop);
    li.prepend(makeText("span", "num", i + 1));
    ul.appendChild(li);
  });
  showMap();
};

// すべて／直売所／スーパー の切り替え
document.querySelectorAll(".segment-btn").forEach((button) => {
  button.addEventListener("click", () => {
    document.querySelector(".segment-btn.selected").classList.remove("selected");
    button.classList.add("selected");
    nearType = button.textContent;
    if (currentPos !== null) {
      showNearList();
    }
  });
});
