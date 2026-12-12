// 自分用の記録（localStorage）。このスマホ（ブラウザ）の中だけに保存される

const FAVORITES_KEY = "nonoichi-favorites"; // お気に入りの店の id の配列
const ONLY_FAV_KEY = "nonoichi-only-favorites"; // 「お気に入りだけ表示」を選んでいるか（"true" / "false"）
const MEMOS_KEY = "nonoichi-memos"; // メモの配列

// localStorage から配列を読む
// まだ何も無いとき・中身が壊れているときは空の配列にする（アプリを止めない）
const loadList = (key) => {
  const text = localStorage.getItem(key);
  if (text === null) {
    return [];
  }
  try {
    const list = JSON.parse(text);
    return list instanceof Array ? list : []; // 配列でなければ壊れているとみなす
  } catch (error) {
    return [];
  }
};

// ---------- お気に入り ----------

// お気に入りの店の id の配列を読む
const loadFavorites = () => {
  return loadList(FAVORITES_KEY);
};

// お気に入りの店の id の配列を保存する
const saveFavorites = (list) => {
  localStorage.setItem(FAVORITES_KEY, JSON.stringify(list));
};

// お気に入りに入っていれば true
const isFavorite = (shopId) => {
  return loadFavorites().includes(shopId);
};

// お気に入りに入っていれば外し、無ければ足す。足したら true を返す
const toggleFavorite = (shopId) => {
  const list = loadFavorites();
  if (list.includes(shopId)) {
    saveFavorites(list.filter((id) => id !== shopId));
    return false;
  }
  list.push(shopId);
  saveFavorites(list);
  return true;
};

// 「お気に入りだけ表示」を覚えておく
const loadOnlyFavorites = () => {
  return localStorage.getItem(ONLY_FAV_KEY) === "true";
};

const saveOnlyFavorites = (on) => {
  localStorage.setItem(ONLY_FAV_KEY, on ? "true" : "false");
};

// ---------- メモ ----------
// メモ1件：{ id, shopId, shopName, date: "2026-12-08", item, rating: 1〜5, comment, photo: JPEG の文字 か "" }

const PHOTO_WIDTH = 400; // 写真はこの幅まで縮める（localStorage は約5MBしか入らない）

let memoRating = 0; // 選んでいる星の数（0 はまだ選んでいない）
let memoPhoto = ""; // 縮めた写真（JPEG を文字にしたもの）
let memoShopId = ""; // メモ画面を開いたときに選んでおく店（店の画面の「メモを書く」から）
let deletingMemoId = null; // 「本当に消す」を出しているメモの id

// メモの配列を読む
const loadMemos = () => {
  return loadList(MEMOS_KEY);
};

// メモを足して保存する（並べ替えは表示するときにする）。容量がいっぱいで保存できなければ false
const saveMemo = (memo) => {
  const list = loadMemos();
  list.push(memo);
  try {
    localStorage.setItem(MEMOS_KEY, JSON.stringify(list));
    return true;
  } catch (error) {
    return false;
  }
};

// id のメモを消す
const deleteMemo = (id) => {
  const list = loadMemos().filter((memo) => memo.id !== id);
  localStorage.setItem(MEMOS_KEY, JSON.stringify(list));
};

// 日付を input type="date" の形「2026-12-08」にする
const toDateValue = (date) => {
  const two = (n) => (n < 10 ? `0${n}` : `${n}`);
  return `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`;
};

// 「2026-12-08」→「2026/12/08」
const toDateText = (value) => {
  return `${value.slice(0, 4)}/${value.slice(5, 7)}/${value.slice(8, 10)}`;
};

// ★の数を「★★★★☆」の形にする
const toStars = (rating) => {
  let text = "";
  for (let i = 1; i <= 5; i++) {
    text += i <= rating ? "★" : "☆";
  }
  return text;
};

// 星のボタンの色を、選んだ数に合わせる
const showRating = () => {
  document.querySelectorAll(".star").forEach((star, i) => {
    if (i < memoRating) {
      star.classList.add("on");
    } else {
      star.classList.remove("on");
    }
  });
};

// お知らせを出す（error が true なら茶色）
const showMemoMessage = (text, error) => {
  const message = document.getElementById("memo-message");
  message.textContent = text;
  if (error) {
    message.classList.add("error");
  } else {
    message.classList.remove("error");
  }
};

// 選んだ写真を表示する。写真が無ければ隠す
const showMemoPhoto = () => {
  const preview = document.getElementById("memo-photo-preview");
  if (memoPhoto !== "") {
    document.getElementById("memo-photo-img").src = memoPhoto;
    preview.classList.remove("is-hidden");
  } else {
    preview.classList.add("is-hidden");
  }
};

// 写真のファイルを読み込み、Canvas で幅 PHOTO_WIDTH まで縮めて JPEG の文字にする
// 【授業外】URL.createObjectURL（ファイルを img で読めるようにする）、canvas.toDataURL（Canvas を JPEG にする）
const shrinkPhoto = (file) => {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const scale = img.width > PHOTO_WIDTH ? PHOTO_WIDTH / img.width : 1; // 小さい写真はそのまま
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url); // 読み終わったら片付ける
      resolve(canvas.toDataURL("image/jpeg", 0.7)); // 画質 0.7 の JPEG
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("写真を読み込めませんでした"));
    };
    img.src = url;
  });
};

// お店の選択肢を作る。近い順（現在地が無ければデータの順）で、緯度経度の無い店は後ろ
const fillShopSelect = () => {
  const select = document.getElementById("memo-shop");
  const keep = memoShopId !== "" ? memoShopId : select.value; // 選んでいた店
  select.innerHTML = "";

  const first = document.createElement("option");
  first.value = "";
  first.textContent = "お店を選んでください";
  select.appendChild(first);

  let list = shops.filter((shop) => shop.hasLocation());
  if (currentPos !== null) {
    list.sort((a, b) => a.distanceKm(currentPos.lat, currentPos.lng) - b.distanceKm(currentPos.lat, currentPos.lng));
  }
  list = list.concat(shops.filter((shop) => !shop.hasLocation()));

  list.forEach((shop) => {
    const option = document.createElement("option");
    option.value = shop.id;
    option.textContent = shop.name;
    select.appendChild(option);
  });
  select.value = keep;
  memoShopId = "";
};

// これまでのメモの1行
const makeMemoRow = (memo) => {
  const li = document.createElement("li");
  li.classList.add("row", "memo-row");

  // 写真（無ければ「写真」の灰色の四角）
  const photo = document.createElement("div");
  photo.classList.add("photo");
  if (memo.photo !== "") {
    const img = document.createElement("img");
    img.src = memo.photo;
    img.alt = memo.item;
    photo.appendChild(img);
  } else {
    photo.textContent = "写真";
  }
  li.appendChild(photo);

  const text = document.createElement("div");
  text.classList.add("row-text");
  text.appendChild(makeText("p", "row-title", memo.item !== "" ? memo.item : "（買ったもの未記入）"));
  text.appendChild(makeText("p", "row-sub", `${memo.shopName}　${toDateText(memo.date)}`));
  if (memo.comment !== "") {
    const comment = makeText("p", "row-sub", memo.comment);
    comment.classList.add("memo-comment");
    text.appendChild(comment);
  }
  li.appendChild(text);

  // 右に星と「消す」。1回目で「本当に消す」になり、2回目で消える
  const right = document.createElement("div");
  right.classList.add("memo-right");
  right.appendChild(makeText("p", "memo-stars", toStars(memo.rating)));
  const del = makeText("button", "text-btn", deletingMemoId === memo.id ? "本当に消す" : "消す");
  if (deletingMemoId === memo.id) {
    del.classList.add("confirm");
  }
  del.addEventListener("click", () => {
    if (deletingMemoId === memo.id) {
      deleteMemo(memo.id);
      deletingMemoId = null;
      showMemoMessage("メモを消しました", false);
    } else {
      deletingMemoId = memo.id;
    }
    showMemoList();
  });
  right.appendChild(del);
  li.appendChild(right);
  return li;
};

// これまでのメモを新しい順（日付の新しい順、同じ日なら後で書いた順）に出す
const showMemoList = () => {
  const list = loadMemos();
  list.sort((a, b) => {
    if (a.date !== b.date) {
      return a.date < b.date ? 1 : -1;
    }
    return b.id - a.id;
  });
  const ul = document.getElementById("memo-list");
  ul.innerHTML = "";
  if (list.length === 0) {
    ul.appendChild(makeText("li", "empty-note", "まだメモはありません"));
    return;
  }
  list.forEach((memo) => {
    ul.appendChild(makeMemoRow(memo));
  });
};

// 入力欄を空に戻す（日付は今日）
const resetMemoForm = () => {
  document.getElementById("memo-date").value = toDateValue(new Date());
  document.getElementById("memo-item").value = "";
  document.getElementById("memo-comment").value = "";
  document.getElementById("memo-photo").value = "";
  memoRating = 0;
  memoPhoto = "";
  showRating();
  showMemoPhoto();
};

// メモ画面を開いたとき（app.js の showScreen から呼ぶ）
const openMemoScreen = () => {
  fillShopSelect();
  if (document.getElementById("memo-date").value === "") {
    document.getElementById("memo-date").value = toDateValue(new Date());
  }
  deletingMemoId = null;
  showMemoMessage("", false);
  showMemoList();
};

// 星を押す
document.querySelectorAll(".star").forEach((star, i) => {
  star.addEventListener("click", () => {
    memoRating = i + 1;
    showRating();
  });
});

// 写真を撮る・選ぶ
document.getElementById("memo-photo").addEventListener("change", async () => {
  const file = document.getElementById("memo-photo").files[0];
  if (!file) {
    return;
  }
  try {
    memoPhoto = await shrinkPhoto(file);
    showMemoMessage("", false);
  } catch (error) {
    memoPhoto = "";
    showMemoMessage("写真を読み込めませんでした。別の写真を選んでください", true);
  }
  showMemoPhoto();
});

// 写真をやめる
document.getElementById("memo-photo-clear").addEventListener("click", () => {
  memoPhoto = "";
  document.getElementById("memo-photo").value = "";
  showMemoPhoto();
});

// 保存する
document.getElementById("memo-save").addEventListener("click", () => {
  const select = document.getElementById("memo-shop");
  const date = document.getElementById("memo-date").value;
  if (select.value === "") {
    showMemoMessage("お店を選んでください", true);
    return;
  }
  if (date === "") {
    showMemoMessage("日付を入れてください", true);
    return;
  }
  if (memoRating === 0) {
    showMemoMessage("評価の星を押してください", true);
    return;
  }

  const shop = shops.filter((s) => s.id === select.value)[0];
  const memo = {
    id: Date.now(),
    shopId: shop.id,
    shopName: shop.name, // 店のデータが変わっても名前が残るように
    date: date,
    item: document.getElementById("memo-item").value.trim(),
    rating: memoRating,
    comment: document.getElementById("memo-comment").value.trim(),
    photo: memoPhoto,
  };

  if (saveMemo(memo)) {
    resetMemoForm();
    showMemoMessage("保存しました", false);
    showMemoList();
  } else {
    showMemoMessage("容量がいっぱいです。古いメモを消してください", true);
  }
});
