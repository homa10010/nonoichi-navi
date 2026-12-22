// くわしい画面（店の紹介・野菜の紹介）

// id の要素に文字を入れる。空なら「情報なし」
const setText = (id, text) => {
  document.getElementById(id).textContent = text || "情報なし";
};

// ---------- 店の紹介 ----------

// 店で確認した野菜の1行を作る
const makeItemRow = (item) => {
  // 野菜のデータにあるものは、写真と旬の帯が付いた行にする
  const veg = vegetables.find((v) => v.id === item.vegId);
  if (veg) {
    return makeVegRow(veg);
  }
  const li = makeText("li", "row row-plain", "");
  li.appendChild(makeText("p", "row-title", item.name));
  return li;
};

// 「この店の野菜」を作る
const showShopVeg = (shop) => {
  const note = document.getElementById("shop-veg-note");
  const ul = document.getElementById("shop-veg-list");
  ul.innerHTML = "";

  if (shop.type === "スーパー") {
    // スーパー：店で確認した野菜だけを出す
    note.textContent = `お店で確認した石川県産の野菜です（${shop.checkedText}に確認）`;
    shop.items.forEach((item) => ul.appendChild(makeItemRow(item)));
  } else if (shop.sellsVeg) {
    // 直売所：今月が旬の野菜を出す
    note.textContent =
      "直売所なので、旬の地元野菜はだいたいそろいます（品ぞろえは日によって変わります）。" +
      `${getThisMonth()}月が旬の野菜は次のとおりです。`;
    getSeasonVeg().forEach((veg) => ul.appendChild(makeVegRow(veg)));
  } else {
    note.textContent = "野菜の品ぞろえは、お店に確認してください。";
  }
};

// 店の紹介を開く
const openShop = (shop) => {
  setText("shop-type", shop.type);
  setText("shop-name", shop.name);
  setText("shop-distance", `直線で ${getKmText(shop)}`);
  setText("shop-hours", shop.hoursText);
  setText("shop-closed", shop.closedText);
  setText("shop-address", shop.address);
  setText("shop-tel", shop.tel);
  setText("shop-parking", shop.parking);
  setText("shop-intro", shop.intro);
  showShopVeg(shop);

  // Google マップで店までの道順を開く
  document.getElementById("shop-route").href =
    `https://www.google.com/maps/dir/?api=1&destination=${shop.lat},${shop.lng}`;

  goScreen("screen-shop");
};

// ---------- 野菜の紹介 ----------

const NEAR_DIRECT_COUNT = 3; // 野菜の画面に出す直売所の数

// 店の一覧を作る
const fillShopList = (id, list) => {
  const ul = document.getElementById(id);
  ul.innerHTML = "";
  list.forEach((shop) => ul.appendChild(makeShopRow(shop)));
};

// 野菜の紹介を開く
const openVeg = (veg) => {
  const photo = document.getElementById("veg-photo");
  photo.src = veg.photo;
  photo.alt = veg.name;
  const credit = document.getElementById("veg-photo-credit");
  credit.textContent = "";
  if (veg.photoCredit) {
    writePhotoCredit(credit, veg);
  }

  setText("veg-name", veg.name);
  setText("veg-sub", `${veg.category}／産地：${veg.area}`);
  setText("veg-description", veg.description);
  setText("veg-season-text", veg.seasonText);
  setText("veg-how", veg.howToEat);
  drawSeasonBar(document.getElementById("veg-calendar"), veg.season, getThisMonth(), true);

  // 店の一覧は現在地が決まってから出す
  if (currentPos !== null) {
    // この野菜を確認した店
    const found = shops.filter((shop) => shop.hasVeg(veg.id));
    document.getElementById("veg-found").classList.toggle("is-hidden", found.length === 0);
    fillShopList("veg-found-list", sortByDistance(found));

    // 近くの直売所
    const direct = shops.filter((shop) => shop.type === "直売所" && shop.sellsVeg && !shop.hasVeg(veg.id));
    fillShopList("veg-direct-list", sortByDistance(direct).slice(0, NEAR_DIRECT_COUNT));
  }

  // 出典
  const source = document.getElementById("veg-source");
  source.innerHTML = "";
  veg.source.forEach((text) => source.appendChild(makeText("li", "", text)));

  goScreen("screen-veg");
};
