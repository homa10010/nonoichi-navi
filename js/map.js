// 「近く」画面の地図（Mapbox GL JS）

let map = null; // 地図（最初に「近く」画面を開いたときに作る）
let mapLoaded = false; // 地図の準備ができたら true

// 1つの点のデータ（GeoJSON）を作る。座標は [経度, 緯度] の順
const makePoint = (pos, properties) => {
  return {
    type: "Feature",
    properties: properties,
    geometry: { type: "Point", coordinates: [pos.lng, pos.lat] },
  };
};

// 現在地と店の位置を地図に入れる
const setMapData = () => {
  map.getSource("current").setData(makePoint(currentPos, {}));
  map.getSource("shops").setData({
    type: "FeatureCollection",
    features: nearShops.map((shop, i) => makePoint(shop, { number: i + 1 })), // 番号は一覧と同じ
  });
};

// 店の印を押したときに吹き出しを出す
const showPopup = (e) => {
  const number = e.features[0].properties.number;
  const shop = nearShops[number - 1];

  const box = document.createElement("div");
  box.appendChild(makeText("p", "popup-name", `${number}　${shop.name}`));
  box.appendChild(makeText("p", "row-sub", `営業時間　${shop.hoursText}`));
  const button = makeText("button", "popup-btn", "詳しく見る");
  button.addEventListener("click", () => openShop(shop));
  box.appendChild(button);

  new mapboxgl.Popup().setLngLat([shop.lng, shop.lat]).setDOMContent(box).addTo(map);
};

// 地図を作る
const createMap = () => {
  mapboxgl.accessToken = MAPBOX_TOKEN;
  map = new mapboxgl.Map({
    container: "map",
    style: "mapbox://styles/mapbox/streets-v12",
    center: [currentPos.lng, currentPos.lat],
    zoom: 11, // 近くの数店が入る大きさ
  });
  map.addControl(new mapboxgl.NavigationControl()); // 拡大・縮小のボタン
  map.addControl(new MapboxLanguage({ defaultLanguage: "ja" })); // 地名を日本語にする

  map.on("load", () => {
    const empty = { type: "FeatureCollection", features: [] };

    // 店（白い丸）
    map.addSource("shops", { type: "geojson", data: empty });
    map.addLayer({
      id: "shops",
      type: "circle",
      source: "shops",
      layout: { "circle-sort-key": ["*", -1, ["get", "number"]] }, // 近い店を手前に描く
      paint: {
        "circle-radius": 12,
        "circle-color": "#ffffff",
        "circle-stroke-width": 2,
        "circle-stroke-color": "#222222",
      },
    });
    // 店の番号
    map.addLayer({
      id: "shop-numbers",
      type: "symbol",
      source: "shops",
      layout: {
        "text-field": ["to-string", ["get", "number"]],
        "text-size": 12,
        "symbol-sort-key": ["get", "number"], // 重なったら近い店の番号を残す
      },
    });

    // 現在地（緑の丸）
    map.addSource("current", { type: "geojson", data: empty });
    map.addLayer({
      id: "current",
      type: "circle",
      source: "current",
      paint: {
        "circle-radius": 8,
        "circle-color": "#2f6b3c",
        "circle-stroke-width": 3,
        "circle-stroke-color": "#ffffff",
      },
    });

    map.on("click", "shops", showPopup);
    mapLoaded = true;
    setMapData();
  });
};

// 「近く」画面が見えているときに、地図を作るか新しくする
const showMap = () => {
  if (currentScreen !== "screen-near" || currentPos === null) {
    return;
  }
  if (map === null) {
    createMap();
  } else if (mapLoaded) {
    map.resize(); // 画面の幅が変わっていたら合わせ直す
    setMapData();
  }
};
