// 「近く」画面の地図（Mapbox GL JS v3.32.0。第8回のサンプルと同じ書き方）

let map = null; // 地図（最初に「近く」画面を開いたときに作る）
let mapReady = null; // 地図の読み込みが終わったら resolve する Promise

// Canvas で絵を描いて、Mapbox で使える画像（ImageData）にする
// 2倍の大きさで描き、addImage の pixelRatio: 2 で半分の大きさに表示する（線がぼやけない）
const makeIcon = (size, draw) => {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  draw(ctx, size);
  return ctx.getImageData(0, 0, size, size);
};

// 店の番号を入れる四角（白地に黒い枠。番号の文字はレイヤーで重ねる）
const makeNumberBox = () => {
  return makeIcon(48, (ctx, size) => {
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, size, size);
    ctx.strokeStyle = "#222222";
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, size - 4, size - 4);
  });
};

// 現在地の緑の丸（白いふちどり）
const makeCurrentDot = () => {
  return makeIcon(40, (ctx, size) => {
    ctx.beginPath();
    ctx.arc(size / 2, size / 2, size / 2 - 2, 0, Math.PI * 2);
    ctx.fillStyle = "#ffffff";
    ctx.fill();
    ctx.beginPath();
    ctx.arc(size / 2, size / 2, size / 2 - 8, 0, Math.PI * 2);
    ctx.fillStyle = "#2f6b3c";
    ctx.fill();
  });
};

// 地図を作る。pos を中心にする
const initMap = (pos) => {
  mapboxgl.accessToken = MAPBOX_TOKEN;
  map = new mapboxgl.Map({
    container: "map",
    style: "mapbox://styles/mapbox/streets-v12",
    center: [pos.lng, pos.lat], // Mapbox は [経度, 緯度] の順
    zoom: 12, // 近くの数店（2〜3km）が地図に入る大きさ
  });

  // 拡大・縮小のボタン
  map.addControl(new mapboxgl.NavigationControl());

  // 地図中の文字を日本語表示
  map.addControl(new MapboxLanguage({ defaultLanguage: "ja" }));

  // 右下の Mapbox と OpenStreetMap の表示は Mapbox が自動で出す（消さない）

  mapReady = new Promise((resolve) => {
    map.on("load", () => {
      map.addImage("number-box", makeNumberBox(), { pixelRatio: 2 });
      map.addImage("current-dot", makeCurrentDot(), { pixelRatio: 2 });

      // 現在地（データはあとで setData で入れる）
      map.addSource("current", {
        type: "geojson",
        data: { type: "FeatureCollection", features: [] },
      });
      map.addLayer({
        id: "current",
        type: "symbol",
        source: "current",
        layout: {
          "icon-image": "current-dot",
          "icon-allow-overlap": true,
        },
      });

      // 店（四角の上に番号の文字を重ねる）
      map.addSource("shops", {
        type: "geojson",
        data: { type: "FeatureCollection", features: [] },
      });
      map.addLayer({
        id: "shops",
        type: "symbol",
        source: "shops",
        layout: {
          "icon-image": "number-box",
          "icon-allow-overlap": true,
          "text-field": ["to-string", ["get", "number"]],
          "text-size": 12,
          "text-allow-overlap": true,
          // 値の小さい順に描くので、番号にマイナスをかけて1番を一番上にする
          "symbol-sort-key": ["*", -1, ["get", "number"]],
        },
        paint: {
          "text-color": "#222222",
        },
      });

      // 店のマーカーを押すとポップアップを出す
      map.on("click", "shops", (e) => {
        const coordinates = e.features[0].geometry.coordinates.slice();
        const p = e.features[0].properties;
        const html =
          `<p class="popup-name">${p.number}　${p.name}</p>` +
          `<p class="popup-status"><span class="status ${p.state}">${p.label}</span>${p.text}</p>` +
          `<button id="popup-detail" class="popup-btn">詳しく見る</button>`;

        new mapboxgl.Popup().setLngLat(coordinates).setHTML(html).addTo(map);

        // 「詳しく見る」で店の紹介へ
        document.getElementById("popup-detail").addEventListener("click", () => {
          openShopById(p.id);
        });
      });

      // マーカーの上ではマウスを指の形にする
      map.on("mouseenter", "shops", () => {
        map.getCanvas().style.cursor = "pointer";
      });
      map.on("mouseleave", "shops", () => {
        map.getCanvas().style.cursor = "";
      });

      resolve();
    });
  });
};

// 現在地と、近い順の店（{ shop, km } の配列）を地図に出す
// 番号は配列の順番 + 1 なので、一覧の番号と同じになる
const showMapShops = async (pos, list, date) => {
  if (map === null) {
    initMap(pos);
  } else {
    // 隠れている間に画面の幅が変わる（スマホを横にするなど）と地図が枠に合わなくなるので合わせ直す
    map.resize();
  }
  await mapReady;

  map.getSource("current").setData({
    type: "FeatureCollection",
    features: [
      {
        type: "Feature",
        properties: {},
        geometry: { type: "Point", coordinates: [pos.lng, pos.lat] },
      },
    ],
  });

  const features = [];
  list.forEach((item, i) => {
    const status = item.shop.getStatus(date);
    features.push({
      type: "Feature",
      properties: {
        number: i + 1,
        id: item.shop.id,
        name: item.shop.name,
        state: status.state,
        label: status.label,
        text: status.text,
      },
      geometry: { type: "Point", coordinates: [item.shop.lng, item.shop.lat] },
    });
  });
  map.getSource("shops").setData({ type: "FeatureCollection", features: features });
};
