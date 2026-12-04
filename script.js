// ==========================================================
// 폐관 전야 — 혼자 모드 (1인칭 레이캐스팅 프로토타입)
// 구성: 지도 → 퍼즐 데이터 → 텍스처 → 스프라이트 → 상태 → 소리
//       → 렌더러 → 미니맵·목표 → 상호작용 → 모달 → 루프 → 입력
// ==========================================================
'use strict';

(() => {
  const MW = 44,
    MH = 30,
    LIMIT = 60 * 60 * 1000,
    EYE = 0.5,
    WH = 1.3,
    BS = 16,
    BW = MW * BS,
    BH = MH * BS;
  const cv = document.getElementById('cv'),
    ctx = cv.getContext('2d');
  const $ = id => document.getElementById(id);
  const P = v => v + 0.5;
  const esc = s =>
    String(s).replace(
      /[&<>"']/g,
      c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
    );
  const mk = (w, h) => {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  };
  const px32 = c =>
    new Uint32Array(c.getContext('2d').getImageData(0, 0, c.width, c.height).data.buffer);

  // ---------- 지도 ----------
  const G = [];
  for (let y = 0; y < MH; y++) G.push(Array(MW).fill('#'));
  const fill = (x1, y1, x2, y2, c = '.') => {
    for (let y = y1; y <= y2; y++) for (let x = x1; x <= x2; x++) G[y][x] = c;
  };
  fill(1, 1, 14, 9);
  fill(16, 1, 27, 9);
  fill(29, 1, 42, 9);
  fill(1, 11, 42, 13);
  fill(16, 14, 27, 14);
  fill(1, 15, 14, 20);
  fill(16, 15, 27, 20);
  fill(29, 15, 42, 20);
  fill(1, 22, 12, 28);
  fill(14, 22, 31, 28);
  fill(33, 22, 42, 28);
  [
    [7, 10],
    [8, 10],
    [21, 10],
    [22, 10],
    [35, 10],
    [36, 10],
    [7, 14],
    [8, 14],
    [35, 14],
    [36, 14],
    [13, 25],
    [13, 26],
    [32, 25],
    [32, 26],
  ].forEach(([x, y]) => (G[y][x] = '.'));
  G[21][21] = G[21][22] = 'D';
  G[29][21] = G[29][22] = 'G';
  const ROOMS = [
    {
      n: '공룡 화석실',
      s: 'Fossil Hall',
      x1: 1,
      y1: 1,
      x2: 14,
      y2: 9,
      wall: '#8c8068',
      wood: '#4a3a28',
      t: '거대한 뼈대가 어둠 속에 서 있다. 받침대 몇 곳이 비어 있다.',
    },
    {
      n: '광물실',
      s: 'Minerals',
      x1: 16,
      y1: 1,
      x2: 27,
      y2: 9,
      wall: '#5f6b78',
      wood: '#2c3038',
      t: '유리 진열대가 손전등 빛을 되쏜다.',
    },
    {
      n: '천체관',
      s: 'Planetarium',
      x1: 29,
      y1: 1,
      x2: 42,
      y2: 9,
      wall: '#272c48',
      wood: '#181b2e',
      t: '둥근 천장. 어릴 때 여기서 처음 별자리를 배웠었다.',
    },
    {
      n: '전시동 복도',
      s: 'Gallery Corridor',
      x1: 1,
      y1: 11,
      x2: 42,
      y2: 13,
      wall: '#7a776a',
      wood: '#3d342a',
      t: '',
    },
    {
      n: '관장실',
      s: "Director's Office",
      x1: 1,
      y1: 15,
      x2: 14,
      y2: 20,
      wall: '#6e5038',
      wood: '#3a2618',
      t: '오래된 나무 냄새. 벽에 커다란 금고가 박혀 있다.',
    },
    {
      n: '중앙홀',
      s: 'Central Hall',
      x1: 16,
      y1: 14,
      x2: 27,
      y2: 20,
      wall: '#8a8574',
      wood: '#40372a',
      t: '발소리가 천장까지 울린다.',
    },
    {
      n: '박제 동물실',
      s: 'Taxidermy',
      x1: 29,
      y1: 15,
      x2: 42,
      y2: 20,
      wall: '#646045',
      wood: '#34301f',
      t: '유리 눈들이 일제히 이쪽을 보는 것 같다.',
    },
    {
      n: '경비실',
      s: 'Security Office',
      x1: 1,
      y1: 22,
      x2: 12,
      y2: 28,
      wall: '#56645f',
      wood: '#2c3532',
      t: '모니터 불빛만 깜빡인다. 경비원은 어디 간 걸까.',
    },
    {
      n: '로비',
      s: 'Lobby',
      x1: 14,
      y1: 22,
      x2: 31,
      y2: 28,
      wall: '#8b8475',
      wood: '#3d3326',
      t: '',
    },
    {
      n: '하역장',
      s: 'Loading Dock',
      x1: 33,
      y1: 22,
      x2: 42,
      y2: 28,
      wall: '#6a665c',
      wood: '#3b3830',
      t: '포장 상자들. 벌써 이사 준비가 시작된 모양이다.',
    },
  ];
  const RIDX = new Uint8Array(MW * MH);
  ROOMS.forEach((r, i) => {
    for (let y = r.y1; y <= r.y2; y++) for (let x = r.x1; x <= r.x2; x++) RIDX[y * MW + x] = i + 1;
  });
  for (let y = 0; y < MH; y++)
    for (let x = 0; x < MW; x++)
      if (!RIDX[y * MW + x] && G[y][x] !== '#') {
        RIDX[y * MW + x] = y >= 21 ? 9 : y >= 14 && x < 15 ? 5 : y >= 14 && x > 28 ? 7 : 4;
      }
  const roomAt = (x, y) => {
    const i = RIDX[(y | 0) * MW + (x | 0)];
    return i ? ROOMS[i - 1] : null;
  };

  // ---------- 퍼즐 데이터 ----------
  const MIN = {
    m_q: { n: '석영', h: 7, uv: 0, c: '#e3e7ee' },
    m_f: { n: '형석', h: 4, uv: 2, c: '#8c79d6' },
    m_c: { n: '방해석', h: 3, uv: 1, c: '#efe0b5' },
    m_o: { n: '정장석', h: 6, uv: 0, c: '#e0a88d' },
    m_t: { n: '활석', h: 1, uv: 0, c: '#c3d3bd' },
  };
  const ANI = {
    owl: { n: '부엉이', b: 5 },
    wolf: { n: '늑대', b: 3 },
    deer: { n: '사슴', b: 8 },
    bear: { n: '불곰', b: 2 },
  };
  const ITEM = { skull: '두개골', rib: '갈비뼈', brace: '버팀쇠', card: '비상 해제 카드' };
  const OBJ = [
    { id: 'journal', x: 3, y: 23, s: 'desk', n: '근무 일지' },
    { id: 'monitor', x: 10, y: 23, s: 'mondesk', n: 'CCTV 모니터', em: [0.3, 0.55, 0.7] },
    { id: 'map', x: 17, y: 22.3, s: 'board', n: '관내 안내도' },
    { id: 'panel', x: 21.5, y: 28.4, s: 'panel', n: '비상 해제 패널' },
    { id: 'L', x: 14.2, y: 28.3, s: 'lever', n: '왼쪽 레버' },
    { id: 'R', x: 30.8, y: 28.3, s: 'lever', n: '오른쪽 레버' },
    { id: 'femur', x: 41, y: 27, s: 'bigbone', n: '대퇴골', av: () => !S.femurMoved },
    { id: 'sk_skull', x: 4, y: 2, s: 'socket', n: '두개골 받침대', part: 'skull' },
    { id: 'sk_rib', x: 8, y: 2, s: 'socket', n: '갈비뼈 받침대', part: 'rib' },
    { id: 'sk_femur', x: 12, y: 2, s: 'socket', n: '대퇴골 받침대', part: 'femur' },
    { id: 'drawer', x: 13, y: 8, s: 'drawer', n: '진열장 서랍' },
    { id: 'hall', x: 21.5, y: 15, s: 'board', n: '중앙홀 안내판' },
    { id: 'm_q', x: 18, y: 3, s: 'mineral', n: '광석 진열장' },
    { id: 'm_f', x: 22, y: 3, s: 'mineral', n: '광석 진열장' },
    { id: 'm_c', x: 26, y: 3, s: 'mineral', n: '광석 진열장' },
    { id: 'm_o', x: 19, y: 7, s: 'mineral', n: '광석 진열장' },
    { id: 'm_t', x: 25, y: 7, s: 'mineral', n: '광석 진열장' },
    {
      id: 'uvtext',
      x: 22,
      y: 5,
      s: null,
      n: '바닥의 형광 글씨',
      av: () => S.tool === 'uv' && !S.sw,
    },
    { id: 'console', x: 31, y: 8, s: 'console', n: '투영기 조작대' },
    { id: 'dome', x: 36, y: 4.5, s: 'domeplate', n: '바닥 동판' },
    { id: 'splaque', x: 40, y: 8, s: 'plaque', n: '명판' },
    { id: 'owl', x: 31, y: 16, s: 'owl', n: '부엉이' },
    { id: 'wolf', x: 35, y: 16, s: 'wolf', n: '늑대' },
    { id: 'deer', x: 39, y: 16, s: 'deer', n: '사슴' },
    { id: 'bear', x: 38, y: 19, s: 'bear', n: '불곰' },
    { id: 'crack', x: 41.6, y: 20.3, s: 'crack', n: '진열장 뒤 틈' },
    { id: 'aplaque', x: 30, y: 20, s: 'plaque', n: '안내문' },
    { id: 'safe', x: 4, y: 15.2, s: 'safe', n: '금고' },
    { id: 'A', x: 1.2, y: 18, s: 'key', n: '왼쪽 열쇠' },
    { id: 'B', x: 14.2, y: 18, s: 'key', n: '오른쪽 열쇠' },
    { id: 'desk2', x: 5, y: 19, s: 'desk', n: '관장 책상' },
  ];
  const OB = Object.fromEntries(OBJ.map(o => [o.id, o]));
  const DECO = [
    [7.5, 5.6, 'dino'],
    [2, 1.6, 'plant'],
    [42, 1.6, 'plant'],
    [38, 23, 'crate'],
    [34, 27.5, 'crate'],
    [35, 27.6, 'crate'],
    [34.5, 22.6, 'crate'],
    [16.6, 17, 'bench'],
    [27, 18, 'bench'],
    [3, 15.3, 'shelf'],
    [11, 15.3, 'shelf'],
    [21.5, 28.35, 'exit'],
    [14.5, 23, 'plant'],
    [31, 23, 'plant'],
    [42, 19.8, 'shelf'],
  ];
  const PL = [
    { l: 'A', x: 17, y: 25 },
    { l: 'B', x: 29, y: 27 },
    { l: 'C', x: 25, y: 23 },
    { l: 'D', x: 19, y: 27 },
  ];
  const PLATE = new Uint8Array(MW * MH);
  PL.forEach((p, i) => (PLATE[p.y * MW + p.x] = i + 1));
  const STARS = {
    1: {
      p: [
        [12, 40],
        [30, 66],
        [50, 44],
        [68, 70],
        [88, 36],
      ],
      e: [
        [0, 1],
        [1, 2],
        [2, 3],
        [3, 4],
      ],
    },
    2: {
      p: [
        [30, 18],
        [70, 22],
        [44, 50],
        [50, 48],
        [56, 46],
        [30, 84],
        [72, 82],
      ],
      e: [
        [0, 2],
        [1, 4],
        [2, 3],
        [3, 4],
        [2, 5],
        [4, 6],
      ],
    },
    3: {
      p: [
        [8, 30],
        [24, 26],
        [40, 33],
        [52, 44],
        [56, 66],
        [80, 70],
        [84, 48],
      ],
      e: [
        [0, 1],
        [1, 2],
        [2, 3],
        [3, 4],
        [4, 5],
        [5, 6],
        [6, 3],
      ],
    },
    4: {
      p: [
        [50, 10],
        [50, 44],
        [50, 88],
        [16, 36],
        [84, 52],
      ],
      e: [
        [0, 1],
        [1, 2],
        [3, 1],
        [1, 4],
      ],
    },
    5: {
      p: [
        [16, 16],
        [24, 28],
        [32, 40],
        [40, 54],
        [50, 66],
        [62, 74],
        [76, 72],
        [84, 60],
        [80, 48],
      ],
      e: [
        [0, 1],
        [1, 2],
        [2, 3],
        [3, 4],
        [4, 5],
        [5, 6],
        [6, 7],
        [7, 8],
      ],
    },
    6: {
      p: [
        [14, 62],
        [34, 56],
        [56, 60],
        [74, 40],
        [68, 22],
        [80, 14],
        [56, 40],
      ],
      e: [
        [0, 1],
        [1, 2],
        [2, 3],
        [3, 4],
        [4, 5],
        [2, 6],
        [6, 3],
      ],
    },
  };
  const HINT = {
    p1: [
      '경비실의 근무 일지와 CCTV 모니터를 살펴보세요.',
      '일지의 작은 글씨는 돋보기(3)로 읽혀요. 모니터에서 녹화를 걸고, 로비 바닥 센서를 순서대로 밟은 뒤 돌아와 재생하세요.',
      '녹화 시작 → C, A, D, B 순서로 밟기 → 모니터로 돌아와 재생.',
    ],
    fossil: [
      '공룡 화석실 받침대 세 곳이 비어 있어요.',
      '두개골은 화석실 바닥, 갈비뼈는 중앙홀, 대퇴골은 하역장에 있어요. 대퇴골은 수레로 옮기세요. 양손이 비어야 수레를 밀 수 있어요.',
      '뼈 셋을 받침대에 올리면 진열장 서랍이 열려요. 첫째 자리는 7.',
    ],
    mineral: [
      '광물실 바닥 어딘가에 맨눈으로 안 보이는 글씨가 있어요.',
      'UV(2)로 바닥과 진열장을 비춰 보세요. 가장 밝게 빛나는 돌을 찾고, 그 돌의 굳기를 돋보기(3)로 읽으세요.',
      '형석이 가장 밝게 빛나고 굳기는 4. 둘째 자리는 4.',
    ],
    star: [
      '천체관 명판과 조작대를 보세요.',
      '조작대에서 번호를 바꾼 뒤 천장을 올려다보세요. 국자 모양 일곱 별이 뜨면 바닥 동판을 보세요.',
      '3번이 북두칠성. 셋째 자리는 2.',
    ],
    animal: [
      '박제 동물실 안내문을 읽어 보세요.',
      '청진기(4)를 끼고 동물에게 다가가면 심장 장치 소리가 들려요. 날개 가진 밤 사냥꾼은 누구일까요?',
      '부엉이 심장은 5번 뛰어요. 넷째 자리는 5.',
    ],
    safe: [
      '관장실 금고에 네 자리 숫자를 넣으세요.',
      '첫째부터 화석실 · 광물실 · 천체관 · 박제 동물실 순서예요.',
      '7425',
    ],
    keys: [
      '금고는 양쪽 벽의 열쇠를 함께 돌려야 열려요.',
      '혼자서는 손이 모자라요. 하역장에 있던 버팀쇠로 한쪽을 10초 고정하세요.',
      '버팀쇠를 손에 들고 한쪽 열쇠에 고정 → 10초 안에 반대쪽 열쇠를 돌리기.',
    ],
    final: [
      '로비 정문 비상 해제 패널에 카드를 넣으세요.',
      '좌우 레버를 동시에 당겨야 셔터가 올라가요.',
      '버팀쇠로 한쪽 레버를 고정하고 10초 안에 반대쪽 레버를 당기기.',
    ],
  };
  const TNAME = {
    p1: '전시동 출입문',
    fossil: '공룡 화석실',
    mineral: '광물실',
    star: '천체관',
    animal: '박제 동물실',
    safe: '금고 번호',
    keys: '금고 이중 잠금',
    final: '정문 셔터',
  };
  const MEMO =
    '셔터 점검은 내가 맡겠다고 했다.\n오늘 밤 누군가 남게 된다면, 이 박물관을 끝까지 걸어 보게 하고 싶다.\n뼈를 맞추고, 돌을 비추고, 별을 올려다보고, 심장 소리를 듣고.\n다음 달이면 이 모든 게 창고로 간다.\n— 관장';
  const ANN = [
    [45, '소독 가스 분사까지 45분 남았습니다.'],
    [30, '소독 가스 분사까지 30분.'],
    [15, '15분 뒤 분사합니다. 관내 인원은 즉시 퇴관하십시오.'],
    [5, '5분 남았습니다.'],
    [1, '1분.'],
  ];

  // ---------- 텍스처 ----------
  const rnd = (() => {
    let s = 7;
    return () => (s = (s * 16807) % 2147483647) / 2147483647;
  })();
  const TW = 32,
    TH = 40;
  function wallTex(r, poster) {
    const c = mk(TW, TH),
      g = c.getContext('2d');
    g.fillStyle = r.wall;
    g.fillRect(0, 0, TW, TH);
    for (let i = 0; i < 90; i++) {
      g.fillStyle = `rgba(${rnd() < 0.5 ? 0 : 255},${rnd() < 0.5 ? 0 : 255},${rnd() < 0.5 ? 0 : 255},.05)`;
      g.fillRect((rnd() * TW) | 0, (rnd() * TH) | 0, 1, 1);
    }
    g.fillStyle = r.wood;
    g.fillRect(0, 25, TW, 15);
    g.fillStyle = 'rgba(255,255,255,.08)';
    g.fillRect(0, 25, TW, 1);
    g.fillStyle = 'rgba(0,0,0,.25)';
    g.fillRect(0, 26, TW, 1);
    g.fillRect(15, 27, 1, 10);
    g.fillRect(31, 27, 1, 10);
    g.fillStyle = 'rgba(0,0,0,.4)';
    g.fillRect(0, 37, TW, 3);
    g.fillStyle = 'rgba(0,0,0,.18)';
    g.fillRect(0, 0, TW, 2);
    if (poster) {
      g.fillStyle = '#2a1f14';
      g.fillRect(6, 5, 20, 17);
      g.fillStyle = '#d9cba5';
      g.fillRect(8, 7, 16, 13);
      g.fillStyle = ['#6b4b2e', '#4b6e8a', '#2c3a6e', '#5e6e3a'][poster - 1];
      if (poster === 1) {
        g.fillRect(10, 13, 9, 3);
        g.fillRect(17, 10, 3, 4);
        g.fillRect(11, 16, 1, 3);
        g.fillRect(16, 16, 1, 3);
      } else if (poster === 2) {
        g.beginPath();
        g.moveTo(16, 8);
        g.lineTo(21, 14);
        g.lineTo(16, 19);
        g.lineTo(11, 14);
        g.fill();
      } else if (poster === 3) {
        for (const [x, y] of [
          [10, 10],
          [13, 9],
          [16, 11],
          [18, 13],
          [19, 16],
          [22, 16],
          [22, 13],
        ])
          g.fillRect(x, y, 1.5, 1.5);
      } else {
        g.beginPath();
        g.ellipse(16, 14, 5, 4, 0, 0, 7);
        g.fill();
      }
    }
    return px32(c);
  }
  const WALLT = ROOMS.map(r => wallTex(r, 0)),
    POSTT = ROOMS.map((r, i) => wallTex(r, [1, 2, 3, 0, 4, 4, 4, 0, 1, 0][i]));
  const doorT = (() => {
    const c = mk(TW, TH),
      g = c.getContext('2d');
    g.fillStyle = '#4a3a22';
    g.fillRect(0, 0, TW, TH);
    g.fillStyle = '#7a6238';
    for (let y = 1; y < TH; y += 3) g.fillRect(0, y, TW, 1);
    g.fillStyle = '#d6a948';
    g.fillRect(8, 10, 16, 6);
    g.fillStyle = '#2a1f10';
    g.font = 'bold 5px sans-serif';
    g.fillText('전시동', 9, 15);
    return px32(c);
  })();
  const gateT = (() => {
    const c = mk(TW, TH),
      g = c.getContext('2d');
    g.fillStyle = '#4a4f4d';
    g.fillRect(0, 0, TW, TH);
    g.fillStyle = '#6a7270';
    for (let y = 0; y < TH; y += 3) g.fillRect(0, y, TW, 1);
    g.fillStyle = '#222';
    g.fillRect(0, TH - 3, TW, 3);
    g.fillStyle = '#c7a43a';
    for (let x = 0; x < TW; x += 8) g.fillRect(x, TH - 6, 4, 2);
    return px32(c);
  })();
  const FLOOR = (() => {
    const c = mk(BW, BH),
      g = c.getContext('2d');
    g.fillStyle = '#2a2a26';
    g.fillRect(0, 0, BW, BH);
    const pat = {
      0: ['#6b604c', '#5e543f', 2],
      1: ['#3a3f46', '#33373d', 1],
      2: ['#1d2340', '#1d2340', 0],
      3: ['#5d5b52', '#57554c', 1],
      4: ['#5a3d26', '#4e3420', -1],
      5: ['#7a776c', '#4f4d46', 1],
      6: ['#4f4129', '#463a24', -1],
      7: ['#3f4a47', '#394340', 1],
      8: ['#8a857a', '#3a3833', 1],
      9: ['#4a4842', '#46443e', 0],
    };
    for (let y = 0; y < MH; y++)
      for (let x = 0; x < MW; x++) {
        const i = RIDX[y * MW + x];
        if (!i) continue;
        const [a, b, k] = pat[i - 1],
          X = x * BS,
          Y = y * BS;
        if (k === 2) {
          g.fillStyle = ((x >> 1) + (y >> 1)) % 2 ? a : b;
          g.fillRect(X, Y, BS, BS);
          g.fillStyle = 'rgba(0,0,0,.25)';
          if (x % 2 === 0) g.fillRect(X, Y, 1, BS);
          if (y % 2 === 0) g.fillRect(X, Y, BS, 1);
        } else if (k === 1) {
          g.fillStyle = (x + y) % 2 ? a : b;
          g.fillRect(X, Y, BS, BS);
          g.fillStyle = 'rgba(0,0,0,.22)';
          g.fillRect(X, Y, BS, 1);
          g.fillRect(X, Y, 1, BS);
        } else if (k === -1) {
          g.fillStyle = a;
          g.fillRect(X, Y, BS, BS);
          g.fillStyle = b;
          for (let j = 0; j < BS; j += 4) g.fillRect(X, Y + j, BS, 1);
          g.fillStyle = 'rgba(0,0,0,.25)';
          g.fillRect(X + ((y * 7) % BS), Y, 1, BS);
        } else {
          g.fillStyle = a;
          g.fillRect(X, Y, BS, BS);
        }
        for (let n = 0; n < 10; n++) {
          g.fillStyle = `rgba(${rnd() < 0.5 ? 0 : 255},${rnd() < 0.5 ? 0 : 255},${rnd() < 0.5 ? 0 : 255},.06)`;
          g.fillRect((X + rnd() * BS) | 0, (Y + rnd() * BS) | 0, 1, 1);
        }
      }
    g.fillStyle = '#c9a52f';
    for (let x = 33; x <= 42; x++) g.fillRect(x * BS, 25.9 * BS, BS * 0.6, 2);
    for (const p of PL) {
      const X = p.x * BS,
        Y = p.y * BS;
      g.fillStyle = '#5a6563';
      g.fillRect(X + 1, Y + 1, BS - 2, BS - 2);
      g.fillStyle = '#2a3331';
      g.fillRect(X + 3, Y + 3, BS - 6, BS - 6);
      g.fillStyle = '#cfe0da';
      g.font = 'bold 9px sans-serif';
      g.textAlign = 'center';
      g.fillText(p.l, X + BS / 2, Y + BS / 2 + 3);
    }
    g.fillStyle = '#8a6d2b';
    g.beginPath();
    g.arc(36.5 * BS, 5 * BS, BS * 0.55, 0, 7);
    g.fill();
    return px32(c);
  })();
  const OVER = (() => {
    const c = mk(BW, BH),
      g = c.getContext('2d');
    g.fillStyle = '#fff';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = 'bold 15px "IBM Plex Sans KR",sans-serif';
    g.fillText('둘째 = 가장 밝게 빛나는', 22.5 * BS, 4.9 * BS);
    g.fillText('돌의 굳기', 22.5 * BS, 6 * BS);
    g.font = 'bold 13px sans-serif';
    g.fillText('셋째 — 2', 36.5 * BS, 6.1 * BS);
    const d = c.getContext('2d').getImageData(0, 0, BW, BH).data,
      o = new Uint8Array(BW * BH);
    for (let i = 0; i < o.length; i++) if (d[i * 4 + 3] > 110) o[i] = (i % BW) / BS > 29 ? 2 : 1;
    return o;
  })();
  let CEIL;
  const ceilC = mk(BW, BH),
    cg = ceilC.getContext('2d');
  function buildCeil() {
    cg.fillStyle = '#1b1d1e';
    cg.fillRect(0, 0, BW, BH);
    cg.fillStyle = 'rgba(0,0,0,.35)';
    for (let x = 0; x < BW; x += BS) cg.fillRect(x, 0, 1, BH);
    for (let y = 0; y < BH; y += BS) cg.fillRect(0, y, BW, 1);
    const X0 = 29 * BS,
      Y0 = 1 * BS,
      w = 14 * BS,
      h = 9 * BS;
    cg.fillStyle = '#04060d';
    cg.fillRect(X0, Y0, w, h);
    const r2 = (() => {
      let s = 3;
      return () => (s = (s * 48271) % 2147483647) / 2147483647;
    })();
    for (let i = 0; i < 260; i++) {
      const v = (60 + r2() * 90) | 0;
      cg.fillStyle = `rgb(${v},${v},${v + 25})`;
      cg.fillRect((X0 + r2() * w) | 0, (Y0 + r2() * h) | 0, 1, 1);
    }
    CEIL = px32(ceilC);
  }

  // ---------- 스프라이트 ----------
  const SPR = {};
  function spr(key, w, h, ww, wh, fn, z0 = 0) {
    const c = mk(w, h),
      g = c.getContext('2d');
    fn(g, w, h);
    const d = g.getImageData(0, 0, w, h).data;
    const a = new Uint32Array(d.buffer.slice(0));
    for (let i = 0; i < w * h; i++) if (d[i * 4 + 3] < 120) a[i] = 0;
    SPR[key] = { w, h, ww, wh, z0, d: a };
  }
  const R = (g, x, y, w, h, c) => {
    g.fillStyle = c;
    g.fillRect(x, y, w, h);
  };
  const legs = (g, w, h, c) => {
    R(g, 4, h - 12, 3, 12, c);
    R(g, w - 7, h - 12, 3, 12, c);
  };
  function boneG(g, x, y, len, c = '#e9dfc6') {
    R(g, x, y - 2, len, 4, c);
    for (const s of [x, x + len]) {
      g.fillStyle = c;
      g.beginPath();
      g.arc(s, y - 2, 3, 0, 7);
      g.arc(s, y + 2, 3, 0, 7);
      g.fill();
    }
  }
  spr('desk', 64, 40, 1.1, 0.62, (g, w, h) => {
    R(g, 0, 6, w, 7, '#7d5e3e');
    R(g, 2, 13, w - 4, 4, '#5a4330');
    legs(g, w, h, '#4a3624');
    R(g, 18, 0, 20, 7, '#e2dac2');
    R(g, 40, 2, 10, 5, '#b9ae92');
    R(g, 21, 2, 13, 1, '#8a8070');
    R(g, 21, 4, 10, 1, '#8a8070');
  });
  spr('mondesk', 64, 60, 1.1, 0.95, (g, w, h) => {
    R(g, 0, 26, w, 7, '#7d5e3e');
    R(g, 2, 33, w - 4, 4, '#5a4330');
    legs(g, w, h, '#4a3624');
    R(g, 10, 2, 44, 24, '#20292c');
    R(g, 13, 5, 38, 17, '#4a9aac');
    for (let y = 6; y < 22; y += 2) R(g, 13, y, 38, 1, 'rgba(255,255,255,.15)');
    R(g, 20, 9, 6, 5, '#7fd1e0');
    R(g, 34, 12, 7, 5, '#7fd1e0');
    R(g, 28, 26, 8, 2, '#111');
  });
  spr('board', 48, 64, 0.8, 1.05, (g, w, h) => {
    R(g, 22, 30, 4, 34, '#3a3a36');
    R(g, 0, 0, w, 32, '#2d3b3a');
    R(g, 3, 3, w - 6, 26, '#d9cba5');
    for (let i = 0; i < 5; i++) R(g, 7, 7 + i * 4, 30 - i * 4, 2, '#6b6456');
    R(g, 14, 60, 20, 4, '#3a3a36');
  });
  spr(
    'panel',
    48,
    40,
    0.6,
    0.5,
    (g, w, h) => {
      R(g, 0, 0, w, h, '#4a5250');
      R(g, 2, 2, w - 4, h - 4, '#3a4240');
      R(g, 12, 10, 24, 5, '#0a0a0a');
      R(g, 8, 24, 32, 8, '#2a302e');
      R(g, 36, 28, 4, 4, '#ff6b5a');
    },
    0.35,
  );
  spr(
    'panelOn',
    48,
    40,
    0.6,
    0.5,
    (g, w, h) => {
      R(g, 0, 0, w, h, '#4a5250');
      R(g, 2, 2, w - 4, h - 4, '#3a4240');
      R(g, 12, 10, 24, 5, '#3fe08a');
      R(g, 8, 24, 32, 8, '#2a302e');
      R(g, 36, 28, 4, 4, '#3fe08a');
    },
    0.35,
  );
  for (const [k, on, br] of [
    ['lever', 0, 0],
    ['leverOn', 1, 0],
    ['leverBr', 1, 1],
  ])
    spr(
      k,
      24,
      48,
      0.32,
      0.62,
      (g, w, h) => {
        R(g, 4, 38, 16, 10, '#4a4a48');
        g.strokeStyle = on ? '#3fe08a' : '#d6a948';
        g.lineWidth = 3;
        g.beginPath();
        g.moveTo(12, 40);
        g.lineTo(on ? 12 : 4, on ? 24 : 6);
        g.stroke();
        g.fillStyle = '#c33';
        g.beginPath();
        g.arc(on ? 12 : 4, on ? 22 : 5, 4, 0, 7);
        g.fill();
        if (br) {
          R(g, 2, 30, 20, 4, '#c99a3e');
          R(g, 2, 26, 3, 12, '#c99a3e');
        }
      },
      0.15,
    );
  for (const [k, on, br] of [
    ['key', 0, 0],
    ['keyOn', 1, 0],
    ['keyBr', 1, 1],
  ])
    spr(
      k,
      24,
      32,
      0.28,
      0.36,
      (g, w, h) => {
        R(g, 4, 0, 16, 28, '#3a3328');
        R(g, 6, 2, 12, 24, '#2a241c');
        g.save();
        g.translate(12, 12);
        g.rotate(on ? Math.PI / 2 : 0);
        R(g, -1.5, -8, 3, 12, '#d6a948');
        g.fillStyle = '#d6a948';
        g.beginPath();
        g.arc(0, -8, 3.5, 0, 7);
        g.fill();
        g.restore();
        if (br) {
          R(g, 0, 24, 24, 4, '#c99a3e');
          R(g, 0, 20, 3, 12, '#c99a3e');
        }
      },
      0.45,
    );
  for (const p of ['', 'skull', 'rib', 'femur'])
    spr('socket' + p, 64, 48, 0.95, 0.72, (g, w, h) => {
      R(g, 6, 22, 52, 26, '#5a554b');
      R(g, 4, 20, 56, 4, '#6b665b');
      R(g, 10, 40, 44, 2, 'rgba(0,0,0,.3)');
      if (!p) {
        g.strokeStyle = '#8a8476';
        g.setLineDash([2, 2]);
        g.strokeRect(16, 8, 32, 10);
      } else if (p === 'skull') {
        g.fillStyle = '#e9dfc6';
        g.beginPath();
        g.ellipse(32, 10, 12, 9, 0, 0, 7);
        g.fill();
        R(g, 24, 14, 16, 6, '#e9dfc6');
        g.fillStyle = '#2a2520';
        g.beginPath();
        g.arc(27, 10, 2.5, 0, 7);
        g.arc(37, 10, 2.5, 0, 7);
        g.fill();
      } else if (p === 'rib') {
        g.strokeStyle = '#e9dfc6';
        g.lineWidth = 2;
        for (let i = 0; i < 3; i++) {
          g.beginPath();
          g.arc(32, 24 + i * 4, 13, Math.PI * 1.15, Math.PI * 1.85);
          g.stroke();
        }
      } else boneG(g, 12, 12, 40);
    });
  spr('bigbone', 80, 28, 1.3, 0.42, (g, w, h) => {
    boneG(g, 8, 16, 64);
    R(g, 8, 18, 64, 2, 'rgba(0,0,0,.15)');
  });
  spr('drawer', 64, 48, 0.95, 0.72, (g, w, h) => {
    R(g, 2, 4, 60, 40, '#5a482e');
    R(g, 6, 8, 52, 14, 'rgba(170,210,220,.25)');
    R(g, 6, 26, 52, 14, '#4a3b26');
    R(g, 30, 31, 4, 3, '#d6a948');
    legs(g, w, h, '#3a2c1c');
  });
  spr('drawerOpen', 64, 48, 0.95, 0.72, (g, w, h) => {
    R(g, 2, 4, 60, 40, '#5a482e');
    R(g, 6, 8, 52, 14, 'rgba(170,210,220,.25)');
    R(g, 2, 26, 60, 16, '#9a7a45');
    R(g, 18, 28, 20, 8, '#e9e2cc');
    legs(g, w, h, '#3a2c1c');
  });
  for (const id in MIN)
    spr('min_' + id, 40, 56, 0.55, 0.82, (g, w, h) => {
      R(g, 6, 30, 28, 26, '#2f3438');
      R(g, 4, 28, 32, 3, '#454b50');
      R(g, 6, 4, 28, 24, 'rgba(170,215,230,.22)');
      g.strokeStyle = 'rgba(210,235,245,.5)';
      g.strokeRect(6.5, 4.5, 27, 24);
      g.fillStyle = MIN[id].c;
      g.beginPath();
      g.moveTo(12, 27);
      g.lineTo(16, 12);
      g.lineTo(24, 10);
      g.lineTo(28, 27);
      g.fill();
      R(g, 17, 13, 3, 10, 'rgba(255,255,255,.4)');
      R(g, 12, 38, 16, 3, '#c9b27a');
    });
  spr('console', 64, 44, 1, 0.7, (g, w, h) => {
    R(g, 4, 10, 56, 34, '#2b3140');
    R(g, 0, 6, 64, 8, '#3a4258');
    g.fillStyle = '#d6a948';
    g.beginPath();
    g.arc(20, 10, 5, 0, 7);
    g.fill();
    for (let i = 0; i < 6; i++) R(g, 32 + i * 4, 8, 2, 3, i % 2 ? '#3fe08a' : '#9fc0ff');
    R(g, 8, 20, 48, 2, '#1d2230');
  });
  spr('domeplate', 48, 12, 0.8, 0.12, (g, w, h) => {
    g.fillStyle = '#8a6d2b';
    g.beginPath();
    g.ellipse(24, 6, 23, 5, 0, 0, 7);
    g.fill();
    g.fillStyle = '#b38f3e';
    g.beginPath();
    g.ellipse(24, 5, 18, 3.5, 0, 0, 7);
    g.fill();
  });
  spr('plaque', 32, 56, 0.45, 0.85, (g, w, h) => {
    R(g, 14, 24, 4, 32, '#3a3226');
    R(g, 0, 0, 32, 24, '#7a6532');
    R(g, 3, 3, 26, 18, '#9a8040');
    for (let i = 0; i < 3; i++) R(g, 6, 7 + i * 4, 20 - i * 4, 2, '#e8d48f');
    R(g, 8, 52, 16, 4, '#3a3226');
  });
  const base = (g, w, h) => {
    R(g, 2, h - 8, w - 4, 8, '#2c2a24');
    R(g, 0, h - 10, w, 3, '#3a372f');
  };
  spr('owl', 40, 64, 0.55, 0.95, (g, w, h) => {
    base(g, w, h);
    R(g, 18, 40, 4, 16, '#4a3a28');
    g.fillStyle = '#8a7356';
    g.beginPath();
    g.ellipse(20, 28, 11, 14, 0, 0, 7);
    g.fill();
    g.beginPath();
    g.arc(20, 14, 9, 0, 7);
    g.fill();
    R(g, 12, 5, 3, 5, '#8a7356');
    R(g, 25, 5, 3, 5, '#8a7356');
    g.fillStyle = '#ffd35a';
    g.beginPath();
    g.arc(16, 14, 3, 0, 7);
    g.arc(24, 14, 3, 0, 7);
    g.fill();
    R(g, 15, 13, 2, 2, '#111');
    R(g, 23, 13, 2, 2, '#111');
    R(g, 19, 17, 2, 3, '#5a4630');
  });
  spr('wolf', 72, 52, 1.1, 0.8, (g, w, h) => {
    base(g, w, h);
    g.fillStyle = '#70767d';
    g.beginPath();
    g.ellipse(32, 26, 22, 10, 0, 0, 7);
    g.fill();
    R(g, 14, 30, 5, 14, '#5d6268');
    R(g, 44, 30, 5, 14, '#5d6268');
    g.beginPath();
    g.ellipse(58, 18, 9, 7, -0.3, 0, 7);
    g.fill();
    g.beginPath();
    g.moveTo(54, 12);
    g.lineTo(56, 3);
    g.lineTo(60, 11);
    g.fill();
    R(g, 64, 19, 6, 4, '#5d6268');
    R(g, 60, 16, 2, 2, '#e8e0c0');
    R(g, 6, 22, 8, 4, '#5d6268');
  });
  spr('deer', 72, 96, 1.1, 1.45, (g, w, h) => {
    base(g, w, h);
    g.fillStyle = '#9a6b43';
    g.beginPath();
    g.ellipse(32, 52, 20, 11, 0, 0, 7);
    g.fill();
    R(g, 16, 56, 5, 30, '#83593a');
    R(g, 44, 56, 5, 30, '#83593a');
    R(g, 46, 28, 8, 22, '#9a6b43');
    g.beginPath();
    g.ellipse(52, 26, 8, 6, 0, 0, 7);
    g.fill();
    g.strokeStyle = '#c9a77a';
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(50, 20);
    g.lineTo(44, 4);
    g.moveTo(46, 10);
    g.lineTo(40, 8);
    g.moveTo(54, 20);
    g.lineTo(60, 4);
    g.moveTo(58, 10);
    g.lineTo(64, 8);
    g.stroke();
    R(g, 53, 24, 2, 2, '#111');
  });
  spr('bear', 80, 88, 1.3, 1.45, (g, w, h) => {
    base(g, w, h);
    g.fillStyle = '#5d4430';
    g.beginPath();
    g.ellipse(40, 52, 24, 28, 0, 0, 7);
    g.fill();
    g.beginPath();
    g.arc(40, 20, 14, 0, 7);
    g.fill();
    g.beginPath();
    g.arc(29, 9, 5, 0, 7);
    g.arc(51, 9, 5, 0, 7);
    g.fill();
    R(g, 16, 40, 10, 26, '#4d3626');
    R(g, 54, 40, 10, 26, '#4d3626');
    g.fillStyle = '#7a5a40';
    g.beginPath();
    g.ellipse(40, 25, 6, 5, 0, 0, 7);
    g.fill();
    R(g, 34, 16, 3, 3, '#e8e0c0');
    R(g, 43, 16, 3, 3, '#e8e0c0');
    R(g, 38, 23, 4, 3, '#111');
  });
  spr(
    'crack',
    24,
    48,
    0.3,
    0.6,
    (g, w, h) => {
      g.strokeStyle = '#000';
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(10, 0);
      g.lineTo(14, 16);
      g.lineTo(9, 30);
      g.lineTo(13, 48);
      g.stroke();
      R(g, 12, 20, 9, 8, '#e9e2cc');
      R(g, 13, 22, 6, 1, '#777');
      R(g, 13, 24, 5, 1, '#777');
    },
    0.1,
  );
  spr(
    'crackE',
    24,
    48,
    0.3,
    0.6,
    (g, w, h) => {
      g.strokeStyle = '#000';
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(10, 0);
      g.lineTo(14, 16);
      g.lineTo(9, 30);
      g.lineTo(13, 48);
      g.stroke();
    },
    0.1,
  );
  for (const [k, st] of [
    ['safe', 0],
    ['safeU', 1],
    ['safeO', 2],
  ])
    spr(k, 56, 64, 0.85, 1, (g, w, h) => {
      R(g, 0, 0, w, h, '#5c6466');
      R(g, 0, 0, w, 4, '#737c7e');
      R(g, 4, 6, w - 8, h - 12, st === 2 ? '#1c1f20' : '#50585a');
      if (st < 2) {
        g.strokeStyle = '#2c3133';
        g.lineWidth = 3;
        g.beginPath();
        g.arc(34, 30, 8, 0, 7);
        g.stroke();
        R(g, 12, 14, 10, 14, '#2a2f30');
        for (let i = 0; i < 4; i++) R(g, 14, 16 + i * 3, 6, 1, '#79807f');
        R(g, 12, 8, 5, 4, st ? '#3fe08a' : '#ff6b5a');
      } else {
        R(g, 4, 6, 6, h - 12, '#6a7476');
      }
    });
  spr('skull', 32, 24, 0.36, 0.27, g => {
    g.fillStyle = '#e9dfc6';
    g.beginPath();
    g.ellipse(16, 10, 12, 9, 0, 0, 7);
    g.fill();
    R(g, 8, 14, 16, 8, '#e9dfc6');
    g.fillStyle = '#2a2520';
    g.beginPath();
    g.arc(11, 10, 2.5, 0, 7);
    g.arc(21, 10, 2.5, 0, 7);
    g.fill();
  });
  spr('rib', 36, 28, 0.45, 0.3, g => {
    g.strokeStyle = '#e9dfc6';
    g.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      g.beginPath();
      g.arc(18, 20 + i * 3, 14, Math.PI * 1.1, Math.PI * 1.9);
      g.stroke();
    }
  });
  spr('brace', 40, 14, 0.5, 0.17, g => {
    R(g, 2, 5, 36, 4, '#c99a3e');
    R(g, 2, 1, 4, 12, '#c99a3e');
    R(g, 2, 5, 36, 1, '#ffd77a');
  });
  spr('card', 28, 16, 0.3, 0.17, g => {
    R(g, 2, 2, 24, 12, '#3fe08a');
    R(g, 5, 6, 10, 2, '#0a5');
  });
  spr('cart', 64, 40, 0.95, 0.6, (g, w, h) => {
    R(g, 2, 8, 60, 18, '#7b8084');
    R(g, 2, 8, 60, 3, '#959a9e');
    R(g, 56, 0, 3, 12, '#5a5f62');
    g.fillStyle = '#1a1a1a';
    g.beginPath();
    g.arc(12, 32, 6, 0, 7);
    g.arc(52, 32, 6, 0, 7);
    g.fill();
  });
  spr('cartF', 64, 40, 0.95, 0.6, (g, w, h) => {
    R(g, 2, 8, 60, 18, '#7b8084');
    R(g, 2, 8, 60, 3, '#959a9e');
    R(g, 56, 0, 3, 12, '#5a5f62');
    g.fillStyle = '#1a1a1a';
    g.beginPath();
    g.arc(12, 32, 6, 0, 7);
    g.arc(52, 32, 6, 0, 7);
    g.fill();
    boneG(g, 10, 6, 44);
  });
  spr('crate', 48, 44, 0.8, 0.72, (g, w, h) => {
    R(g, 0, 0, w, h, '#6a5232');
    g.strokeStyle = '#4a381f';
    g.lineWidth = 2;
    g.strokeRect(1, 1, w - 2, h - 2);
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(w, h);
    g.stroke();
    R(g, 12, 16, 24, 10, '#d9cba5');
    R(g, 14, 19, 18, 1, '#555');
  });
  spr('bench', 72, 24, 1.3, 0.42, (g, w, h) => {
    R(g, 0, 4, w, 6, '#6b4f30');
    R(g, 0, 4, w, 1, '#8a6a42');
    R(g, 6, 10, 4, 14, '#3a2c1c');
    R(g, 62, 10, 4, 14, '#3a2c1c');
  });
  spr('shelf', 64, 72, 1, 1.15, (g, w, h) => {
    R(g, 0, 0, w, h, '#3d2f22');
    for (let y = 6; y < h; y += 17) {
      R(g, 3, y + 12, w - 6, 3, '#5a4632');
      for (let x = 6; x < w - 6; x += 5 + (x % 3))
        R(g, x, y, 3, 12, ['#7a5a3a', '#5a6a4a', '#8a3a2a', '#3a4a6a'][x % 4]);
    }
  });
  spr('plant', 32, 56, 0.5, 0.9, (g, w, h) => {
    R(g, 10, 38, 12, 18, '#5a3c28');
    g.fillStyle = '#2f4a2c';
    for (let a = 0; a < 9; a++) {
      g.beginPath();
      g.ellipse(16 + Math.cos(a * 0.7) * 8, 24 + Math.sin(a * 1.3) * 10, 7, 3, a, 0, 7);
      g.fill();
    }
  });
  spr(
    'exit',
    48,
    16,
    0.6,
    0.2,
    (g, w, h) => {
      R(g, 0, 0, w, h, '#0e7a43');
      R(g, 2, 2, w - 4, h - 4, '#13a55a');
      g.fillStyle = '#e9fff2';
      g.font = 'bold 9px sans-serif';
      g.textAlign = 'center';
      g.fillText('비상구', 24, 12);
    },
    1.0,
  );
  spr('dino', 192, 120, 4.4, 2.75, (g, w, h) => {
    g.strokeStyle = '#d9ceb2';
    g.fillStyle = '#d9ceb2';
    g.lineWidth = 3;
    R(g, 30, 112, 130, 8, '#3a3830');
    g.beginPath();
    g.moveTo(14, 40);
    g.quadraticCurveTo(60, 30, 100, 52);
    g.quadraticCurveTo(140, 60, 180, 80);
    g.stroke();
    for (let i = 0; i < 9; i++) {
      const x = 64 + i * 9;
      g.beginPath();
      g.moveTo(x, 50 + i * 1.5);
      g.quadraticCurveTo(x + 4, 70 + i, x, 84 + i * 1.2);
      g.stroke();
    }
    g.beginPath();
    g.ellipse(18, 36, 16, 10, -0.2, 0, 7);
    g.stroke();
    for (let i = 0; i < 6; i++) R(g, 6 + i * 5, 42, 2, 4, '#d9ceb2');
    R(g, 14, 32, 4, 4, '#222');
    for (const x of [84, 124]) {
      g.beginPath();
      g.moveTo(x, 64);
      g.lineTo(x - 6, 88);
      g.lineTo(x + 2, 112);
      g.stroke();
      R(g, x - 4, 110, 12, 3, '#d9ceb2');
    }
    g.beginPath();
    g.moveTo(52, 60);
    g.lineTo(56, 74);
    g.lineTo(62, 72);
    g.stroke();
    R(g, 92, 108, 10, 4, '#3a3830');
    R(g, 98, 90, 4, 22, '#555');
  });

  // ---------- 상태 ----------
  let S,
    keys = {},
    modalOpen = false,
    started = false,
    ac = null,
    last = 0;
  function reset() {
    S = {
      x: 22.5,
      y: 26.6,
      ang: -Math.PI / 2,
      pitch: 0,
      t: 0,
      tool: 'flash',
      sw: null,
      hands: [null, null],
      floor: [
        { id: 'skull', x: 2.5, y: 8 },
        { id: 'rib', x: 19.5, y: 18.2 },
        { id: 'brace', x: 40.5, y: 23.5 },
      ],
      cart: { x: 36.5, y: 25.5, push: false, load: null },
      door: false,
      doorAnim: 0,
      gate: 0,
      rec: { on: false, until: 0, seq: [] },
      tape: null,
      lastPlate: null,
      flash: {},
      fossil: { skull: false, rib: false, femur: false },
      femurMoved: false,
      drawer: false,
      dial: 1,
      held: { A: 0, B: 0, L: 0, R: 0 },
      brace: null,
      safeUnlocked: false,
      safeOpen: false,
      card: false,
      f: {},
      tokens: 3,
      used: 0,
      tier: {},
      log: [],
      memo: '',
      failed: false,
      ended: false,
      paused: false,
      room: null,
      seen: {},
      ann: 0,
      step: 0,
      beat: 0,
      moving: false,
      shake: 0,
      bob: 0,
    };
    G[29][21] = G[29][22] = 'G';
    buildCeil();
    ui();
  }

  // ---------- 소리 ----------
  function beep(f = 660, d = 0.08, type = 'sine', v = 0.05) {
    if (!ac) return;
    try {
      const o = ac.createOscillator(),
        g = ac.createGain();
      o.type = type;
      o.frequency.value = f;
      g.gain.value = v;
      g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + d);
      o.connect(g).connect(ac.destination);
      o.start();
      o.stop(ac.currentTime + d);
    } catch (e) {}
  }
  function thud(v = 0.12) {
    if (!ac) return;
    try {
      const o = ac.createOscillator(),
        g = ac.createGain();
      o.frequency.setValueAtTime(110, ac.currentTime);
      o.frequency.exponentialRampToValueAtTime(40, ac.currentTime + 0.18);
      g.gain.value = v;
      g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + 0.2);
      o.connect(g).connect(ac.destination);
      o.start();
      o.stop(ac.currentTime + 0.22);
    } catch (e) {}
  }
  function noise(d = 0.06, v = 0.05, f = 900) {
    if (!ac) return;
    try {
      const n = (ac.sampleRate * d) | 0,
        b = ac.createBuffer(1, n, ac.sampleRate),
        a = b.getChannelData(0);
      for (let i = 0; i < n; i++) a[i] = (Math.random() * 2 - 1) * (1 - i / n);
      const s = ac.createBufferSource(),
        fl = ac.createBiquadFilter(),
        g = ac.createGain();
      fl.type = 'lowpass';
      fl.frequency.value = f;
      g.gain.value = v;
      s.buffer = b;
      s.connect(fl).connect(g).connect(ac.destination);
      s.start();
    } catch (e) {}
  }
  function ambient() {
    if (!ac) return;
    try {
      const g = ac.createGain();
      g.gain.value = 0.022;
      g.connect(ac.destination);
      for (const f of [49, 73.5]) {
        const o = ac.createOscillator();
        o.frequency.value = f;
        o.connect(g);
        o.start();
      }
      const n = ac.sampleRate * 2,
        b = ac.createBuffer(1, n, ac.sampleRate),
        a = b.getChannelData(0);
      for (let i = 0; i < n; i++) a[i] = Math.random() * 2 - 1;
      const s = ac.createBufferSource(),
        fl = ac.createBiquadFilter(),
        g2 = ac.createGain();
      s.buffer = b;
      s.loop = true;
      fl.type = 'lowpass';
      fl.frequency.value = 380;
      g2.gain.value = 0.018;
      s.connect(fl).connect(g2).connect(ac.destination);
      s.start();
    } catch (e) {}
  }

  // ---------- 렌더러 (레이캐스팅) ----------
  let W = 480,
    H = 270,
    PROJ = 300,
    img,
    buf,
    zbuf,
    cone,
    coneU;
  function alloc() {
    const cw = cv.clientWidth || 960,
      ch = cv.clientHeight || 540,
      asp = cw / ch;
    H = asp < 1 ? 320 : 270;
    W = Math.round(Math.min(600, Math.max(200, H * asp)));
    cv.width = W;
    cv.height = H;
    img = ctx.createImageData(W, H);
    buf = new Uint32Array(img.data.buffer);
    zbuf = new Float32Array(W);
    cone = new Float32Array(W * H);
    coneU = new Float32Array(W * H);
    PROJ = Math.max(H * 1.05, W * 0.62);
    const s = Math.min(W, H) * 0.5;
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        const r = Math.hypot(x - W / 2, (y - H / 2) * 1.1) / s,
          i = y * W + x;
        const a = Math.min(1, Math.max(0, (1.05 - r) / 0.75));
        cone[i] = a * a * (3 - 2 * a);
        const b = Math.min(1, Math.max(0, (0.7 - r) / 0.45));
        coneU[i] = b * b * (3 - 2 * b);
      }
  }
  let LR = 0,
    LG = 0,
    LB = 0,
    FLm = 0,
    UVm = 0,
    GLm = 0,
    LIT = [],
    NL = 0;
  function light(i, d, wx, wy) {
    const a = 1 / (1 + 0.13 * d * d);
    LR = 0.035;
    LG = 0.04;
    LB = 0.05;
    if (FLm) {
      const c = cone[i] * a * 1.45;
      LR += c;
      LG += c * 0.93;
      LB += c * 0.8;
      const g = d < 1.4 ? (1 - d / 1.4) * 0.22 : 0;
      LR += g;
      LG += g;
      LB += g;
    } else if (UVm) {
      const c = coneU[i] * a * 1.2;
      LR += c * 0.45;
      LG += c * 0.25;
      LB += c * 1.05;
    }
    if (GLm || UVm) {
      const g = d < 2.4 ? (1 - d / 2.4) * 0.5 : 0;
      LR += g;
      LG += g * 0.93;
      LB += g * 0.86;
    }
    for (let k = 0; k < NL; k++) {
      const L = LIT[k],
        ex = wx - L[0],
        ey = wy - L[1],
        q = ex * ex + ey * ey;
      if (q < L[2] * L[2]) {
        const f = 1 - Math.sqrt(q) / L[2];
        LR += L[3] * f;
        LG += L[4] * f;
        LB += L[5] * f;
      }
    }
  }
  function shade(c) {
    let r = (c & 255) * LR,
      g = ((c >> 8) & 255) * LG,
      b = ((c >> 16) & 255) * LB;
    return (
      0xff000000 | ((b > 255 ? 255 : b) << 16) | ((g > 255 ? 255 : g) << 8) | (r > 255 ? 255 : r)
    );
  }
  const hash = (x, y) => ((x * 73856093) ^ (y * 19349663)) >>> 0;
  function sprKey(o) {
    switch (o.s) {
      case 'panel':
        return S.card ? 'panelOn' : 'panel';
      case 'lever':
        return S.brace && S.brace.at === o.id
          ? 'leverBr'
          : S.held[o.id] > S.t
            ? 'leverOn'
            : 'lever';
      case 'key':
        return S.brace && S.brace.at === o.id ? 'keyBr' : S.held[o.id] > S.t ? 'keyOn' : 'key';
      case 'socket':
        return 'socket' + (S.fossil[o.part] ? o.part : '');
      case 'drawer':
        return S.drawer ? 'drawerOpen' : 'drawer';
      case 'mineral':
        return 'min_' + o.id;
      case 'crack':
        return S.f.memo ? 'crackE' : 'crack';
      case 'safe':
        return S.safeOpen ? 'safeO' : S.safeUnlocked ? 'safeU' : 'safe';
      default:
        return o.s;
    }
  }
  function render() {
    const px = S.x,
      py = S.y,
      dX = Math.cos(S.ang),
      dY = Math.sin(S.ang),
      pl = W / 2 / PROJ,
      plX = -dY * pl,
      plY = dX * pl;
    const hz =
      (H / 2 +
        S.pitch +
        Math.sin(S.bob) * 1.6 +
        (S.shake > 0 ? (Math.random() - 0.5) * S.shake * 2 : 0)) |
      0;
    const tl = S.sw ? 'sw' : S.tool;
    FLm = tl === 'flash' ? 1 : 0;
    UVm = tl === 'uv' ? 1 : 0;
    GLm = tl === 'mag' || tl === 'steth' || tl === 'sw' ? 1 : 0;
    const fl = 0.5 + Math.sin(S.t / 700) * 0.12 + (Math.random() < 0.02 ? -0.35 : 0);
    LIT = [
      [10.5, 23.3, 2.6, 0.15 * fl, 0.35 * fl, 0.45 * fl],
      [21.9, 28.6, 3, 0.05, 0.4, 0.18],
    ];
    if (S.rec.on) LIT.push([10.5, 23.3, 2, 0.5, 0.05, 0.05]);
    if (S.dial === 3) LIT.push([36.5, 5.6, 2.2, 0.45, 0.38, 0.15]);
    for (const p of PL)
      if (S.flash[p.l] > S.t) LIT.push([p.x + 0.5, p.y + 0.5, 1.8, 0.05, 0.6, 0.25]);
    NL = LIT.length;
    const inUV = UVm;
    for (let x = 0; x < W; x++) {
      const camX = (2 * x) / W - 1,
        rx = dX + plX * camX,
        ry = dY + plY * camX;
      let mx = px | 0,
        my = py | 0;
      const ddx = Math.abs(1 / rx),
        ddy = Math.abs(1 / ry);
      let sx,
        sy,
        sdx,
        sdy,
        side = 0,
        c = '.';
      if (rx < 0) {
        sx = -1;
        sdx = (px - mx) * ddx;
      } else {
        sx = 1;
        sdx = (mx + 1 - px) * ddx;
      }
      if (ry < 0) {
        sy = -1;
        sdy = (py - my) * ddy;
      } else {
        sy = 1;
        sdy = (my + 1 - py) * ddy;
      }
      let lx = mx,
        ly = my;
      for (let k = 0; k < 80; k++) {
        lx = mx;
        ly = my;
        if (sdx < sdy) {
          sdx += ddx;
          mx += sx;
          side = 0;
        } else {
          sdy += ddy;
          my += sy;
          side = 1;
        }
        if (mx < 0 || my < 0 || mx >= MW || my >= MH) {
          c = '#';
          break;
        }
        c = G[my][mx];
        if (c === '#' || c === 'G' || (c === 'D' && S.doorAnim < 1)) break;
      }
      let perp = side === 0 ? sdx - ddx : sdy - ddy;
      if (perp < 0.01) perp = 0.01;
      zbuf[x] = perp;
      let wxh = side === 0 ? py + perp * ry : px + perp * rx;
      wxh -= Math.floor(wxh);
      const hx = px + rx * perp,
        hy = py + ry * perp;
      let tex,
        lift = 0;
      const ri = RIDX[ly * MW + lx] || 4;
      if (c === 'D') {
        tex = doorT;
        lift = S.doorAnim;
      } else if (c === 'G') {
        tex = gateT;
        lift = S.gate;
      } else tex = (hash(mx, my + side * 99) % 6 === 0 ? POSTT : WALLT)[ri - 1];
      const tu = Math.min(TW - 1, (wxh * TW) | 0);
      const top = hz - ((WH - EYE) * PROJ) / perp,
        bot = hz + (EYE * PROJ) / perp;
      const y0 = Math.max(0, top | 0),
        y1 = Math.min(H, bot | 0);
      const dark = side ? 1 : 0.82;
      for (let y = y0; y < y1; y++) {
        const z = EYE - ((y - hz) * perp) / PROJ;
        const zz = z - lift * WH;
        const i = y * W + x;
        if (lift > 0 && zz < 0) {
          buf[i] = 0xff000000;
          continue;
        }
        let tv = (((WH - zz) / WH) * TH) | 0;
        if (tv < 0) tv = 0;
        if (tv >= TH) tv = TH - 1;
        light(i, perp, hx, hy);
        LR *= dark;
        LG *= dark;
        LB *= dark;
        buf[i] = shade(tex[tv * TW + tu]);
      }
      // 바닥
      for (let y = Math.max(y1, hz + 1); y < H; y++) {
        const d = (EYE * PROJ) / (y - hz),
          wx = px + rx * d,
          wy = py + ry * d,
          i = y * W + x;
        if (wx < 0 || wy < 0 || wx >= MW || wy >= MH) {
          buf[i] = 0xff000000;
          continue;
        }
        const bi = ((wy * BS) | 0) * BW + ((wx * BS) | 0),
          tx = wx | 0,
          ty = wy | 0,
          pi = PLATE[ty * MW + tx];
        if (pi && S.flash[PL[pi - 1].l] > S.t) {
          buf[i] = 0xff60e070;
          continue;
        }
        const ov = OVER[bi];
        if (ov === 1 && inUV && coneU[i] > 0.12 && d < 6.5) {
          buf[i] = 0xff50ffc0;
          continue;
        }
        if (ov === 2 && S.dial === 3) {
          buf[i] = 0xff70d8ff;
          continue;
        }
        light(i, d, wx, wy);
        buf[i] = shade(FLOOR[bi]);
      }
      // 천장
      for (let y = Math.min(y0, hz) - 1; y >= 0; y--) {
        const d = ((WH - EYE) * PROJ) / (hz - y),
          wx = px + rx * d,
          wy = py + ry * d,
          i = y * W + x;
        if (wx < 0 || wy < 0 || wx >= MW || wy >= MH) {
          buf[i] = 0xff000000;
          continue;
        }
        const bi = ((wy * BS) | 0) * BW + ((wx * BS) | 0),
          cc = CEIL[bi];
        if (wx >= 29 && wx < 43 && wy >= 1 && wy < 10) {
          buf[i] = cc;
          continue;
        }
        light(i, d, wx, wy);
        buf[i] = shade(cc);
      }
    }
    // 스프라이트
    const list = [];
    const inv = 1 / (plX * dY - dX * plY);
    const add = (x, y, key, o) => {
      const sp = SPR[key];
      if (!sp) return;
      const rx = x - px,
        ry = y - py,
        tx = inv * (dY * rx - dX * ry),
        ty = inv * (-plY * rx + plX * ry);
      if (ty < 0.15) return;
      list.push({ x, y, sp, tx, ty, o });
    };
    for (const o of OBJ) {
      if (!o.s || (o.av && !o.av())) continue;
      add(o.x + 0.5, o.y + 0.5, sprKey(o), o);
    }
    for (const d of DECO) add(d[0] + 0.5, d[1] + 0.5, d[2], null);
    for (const it of S.floor) add(it.x, it.y, it.id, null);
    add(S.cart.x, S.cart.y, S.cart.load ? 'cartF' : 'cart', null);
    list.sort((a, b) => b.ty - a.ty);
    for (const s of list) {
      const sp = s.sp,
        sxc = (W / 2) * (1 + s.tx / s.ty),
        ww = (sp.ww * PROJ) / s.ty,
        hh = (sp.wh * PROJ) / s.ty;
      const top = hz + ((EYE - sp.z0 - sp.wh) * PROJ) / s.ty,
        lft = sxc - ww / 2;
      const x0 = Math.max(0, lft | 0),
        x1 = Math.min(W, (lft + ww) | 0),
        y0 = Math.max(0, top | 0),
        y1 = Math.min(H, (top + hh) | 0);
      const o = s.o,
        em = o && o.em,
        uvg = o && o.s === 'mineral' && inUV ? MIN[o.id].uv : 0;
      for (let x = x0; x < x1; x++) {
        if (s.ty >= zbuf[x]) continue;
        const tu = (((x - lft) / ww) * sp.w) | 0;
        for (let y = y0; y < y1; y++) {
          const c = sp.d[((((y - top) / hh) * sp.h) | 0) * sp.w + tu];
          if (!c) continue;
          const i = y * W + x;
          light(i, s.ty, s.x, s.y);
          if (em) {
            LR = Math.max(LR, em[0]);
            LG = Math.max(LG, em[1]);
            LB = Math.max(LB, em[2]);
          }
          if (uvg && coneU[i] > 0.05 && s.ty < 6) {
            const k = coneU[i];
            if (uvg === 2) {
              LR += k * 0.5;
              LG += k * 1.9;
              LB += k * 2.4;
            } else {
              LR += k * 1.1;
              LG += k * 0.35;
              LB += k * 0.3;
            }
          }
          if (sp === SPR.exit) {
            LR = 1;
            LG = 1;
            LB = 1;
          }
          buf[i] = shade(c);
        }
      }
    }
    ctx.putImageData(img, 0, 0);
    drawSky();
    drawHand();
  }
  function drawSky() {
    const r = roomAt(S.x, S.y);
    if (!r || r.n !== '천체관' || modalOpen) return;
    const k = (S.pitch - H * 0.2) / (H * 0.2);
    if (k <= 0) return;
    const a = Math.min(1, k);
    const R0 = Math.min(W, H) * 0.46,
      cx = W / 2,
      cy = H / 2 + (1 - a) * H * 0.3;
    ctx.save();
    ctx.globalAlpha = a;
    const g = ctx.createRadialGradient(cx, cy, R0 * 0.1, cx, cy, R0);
    g.addColorStop(0, '#141c3a');
    g.addColorStop(1, '#03050c');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, R0, 0, 7);
    ctx.fill();
    ctx.strokeStyle = 'rgba(120,140,200,.35)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.translate(cx, cy);
    ctx.rotate(-(S.ang + Math.PI / 2));
    for (let i = 0; i < 70; i++) {
      const an = i * 2.39996,
        rr = Math.sqrt(((i * 37) % 70) / 70) * R0 * 0.95;
      ctx.fillStyle = 'rgba(170,180,220,.55)';
      ctx.fillRect(Math.cos(an) * rr, Math.sin(an) * rr, 1, 1);
    }
    const st = STARS[S.dial],
      sc = (R0 * 1.5) / 100,
      pt = ([x, y]) => [(x - 50) * sc, (y - 50) * sc];
    ctx.strokeStyle = 'rgba(120,160,255,.8)';
    ctx.lineWidth = 1;
    for (const [i, j] of st.e) {
      const p = pt(st.p[i]),
        q = pt(st.p[j]);
      ctx.beginPath();
      ctx.moveTo(p[0], p[1]);
      ctx.lineTo(q[0], q[1]);
      ctx.stroke();
    }
    for (const s of st.p) {
      const [x, y] = pt(s);
      ctx.fillStyle = 'rgba(255,247,214,.4)';
      ctx.fillRect(x - 3, y - 0.5, 6, 1);
      ctx.fillRect(x - 0.5, y - 3, 1, 6);
      ctx.fillStyle = '#fff7d6';
      ctx.fillRect(x - 1.5, y - 1.5, 3, 3);
    }
    ctx.restore();
  }
  function drawHand() {
    const t = S.sw ? null : S.tool,
      b = Math.sin(S.bob) * 3,
      sw = S.sw ? Math.min(1, (S.sw.until - S.t) / 2000) : 0;
    const x = W * 0.78,
      y = H * 0.86 + b + sw * H * 0.3;
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = '#c48f6a';
    ctx.fillRect(-6, 6, 18, 30);
    ctx.fillStyle = '#2c3e55';
    ctx.fillRect(-10, 22, 26, 20);
    const tt = t || S.sw.to;
    if (tt === 'flash') {
      ctx.fillStyle = '#2b2f33';
      ctx.fillRect(-2, -22, 10, 32);
      ctx.fillStyle = '#4a5056';
      ctx.fillRect(-5, -30, 16, 10);
      ctx.fillStyle = t ? '#fff3c4' : '#555';
      ctx.fillRect(-3, -32, 12, 3);
    } else if (tt === 'uv') {
      ctx.fillStyle = '#2a2140';
      ctx.fillRect(-2, -20, 10, 30);
      ctx.fillStyle = '#4a3a70';
      ctx.fillRect(-5, -28, 16, 10);
      ctx.fillStyle = t ? '#b48cff' : '#555';
      ctx.fillRect(-3, -30, 12, 3);
    } else if (tt === 'mag') {
      ctx.fillStyle = '#6b4b2e';
      ctx.fillRect(1, -8, 5, 20);
      ctx.strokeStyle = '#d6a948';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(3, -20, 11, 0, 7);
      ctx.stroke();
      ctx.fillStyle = 'rgba(180,220,255,.25)';
      ctx.fill();
    } else {
      ctx.strokeStyle = '#333';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-14, 10);
      ctx.quadraticCurveTo(-18, -20, 2, -22);
      ctx.quadraticCurveTo(14, -20, 10, 4);
      ctx.stroke();
      ctx.fillStyle = '#aab';
      ctx.beginPath();
      ctx.arc(-14, 12, 5, 0, 7);
      ctx.fill();
    }
    ctx.restore();
    // 비네트
    const vg = ctx.createRadialGradient(
      W / 2,
      H / 2,
      Math.min(W, H) * 0.35,
      W / 2,
      H / 2,
      Math.max(W, H) * 0.7,
    );
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, S.failed || LIMIT - S.t < 5 * 60000 ? 'rgba(70,0,0,.55)' : 'rgba(0,0,0,.5)');
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, W, H);
  }

  // ---------- 미니맵·목표 ----------
  const mm = $('mm'),
    mx = mm.getContext('2d');
  function goal() {
    const g = $('goal');
    let h;
    if (!S.door)
      h =
        '<b>목표</b><div>정문이 잠겼다. 전시동 출입문도 닫혀 있다.</div><small>로비 서쪽 경비실을 살펴보자.</small>';
    else if (!S.safeUnlocked) {
      const it = [
        ['fossil', '뼈 · 화석실'],
        ['mineral', '돌 · 광물실'],
        ['star', '별 · 천체관'],
        ['animal', '심장 · 박제실'],
      ];
      h =
        '<b>목표</b><div>금고 번호 네 자리를 모으자</div><ul>' +
        it
          .map(([k, n]) => `<li class="${S.f[k] ? 'ok' : ''}">${S.f[k] ? '✓' : '·'} ${n}</li>`)
          .join('') +
        '</ul>' +
        (it.every(([k]) => S.f[k])
          ? '<small>관장실 금고에 넣자.</small>'
          : '<small>번호는 관장실 금고에 넣는다.</small>');
    } else if (!S.safeOpen)
      h =
        '<b>목표</b><div>금고가 이중으로 잠겨 있다</div><small>양쪽 벽 열쇠를 함께 돌려야 한다. 혼자선 손이 모자라다.</small>';
    else if (!S.card && !hasHand('card'))
      h = '<b>목표</b><div>금고가 열렸다</div><small>안에 든 카드를 챙기자.</small>';
    else if (!S.card)
      h = '<b>목표</b><div>비상 해제 카드를 손에 넣었다</div><small>로비 정문 패널로 가자.</small>';
    else h = '<b>목표</b><div>정문 좌우 레버를 동시에 당기자</div>';
    if (g.innerHTML !== h) g.innerHTML = h;
  }
  const TGT = {
    p1: ['경비실'],
    fossil: ['공룡 화석실', '하역장', '중앙홀'],
    mineral: ['광물실'],
    star: ['천체관'],
    animal: ['박제 동물실'],
    safe: ['관장실'],
    keys: ['관장실', '하역장'],
    final: ['로비'],
  };
  function minimap() {
    const w = mm.width,
      h = mm.height,
      s = w / MW;
    mx.clearRect(0, 0, w, h);
    const tg = TGT[target()] || [],
      pulse = 0.5 + Math.sin(S.t / 300) * 0.5;
    for (const r of ROOMS) {
      const seen = S.seen[r.n];
      mx.fillStyle = seen ? 'rgba(120,140,130,.45)' : 'rgba(60,70,66,.25)';
      mx.fillRect(r.x1 * s, r.y1 * s, (r.x2 - r.x1 + 1) * s, (r.y2 - r.y1 + 1) * s);
      if (tg.includes(r.n)) {
        mx.strokeStyle = `rgba(214,169,72,${0.4 + pulse * 0.6})`;
        mx.lineWidth = 2;
        mx.strokeRect(
          r.x1 * s + 1,
          r.y1 * s + 1,
          (r.x2 - r.x1 + 1) * s - 2,
          (r.y2 - r.y1 + 1) * s - 2,
        );
      }
    }
    for (const [x, y] of [
      [7, 10],
      [21, 10],
      [35, 10],
      [7, 14],
      [35, 14],
      [13, 25],
      [32, 25],
    ]) {
      mx.fillStyle = 'rgba(120,140,130,.45)';
      mx.fillRect(x * s, y * s, 2 * s, s * (y === 25 ? 2 : 1));
    }
    mx.fillStyle = S.door ? '#3fe08a' : '#a8853f';
    mx.fillRect(21 * s, 21 * s, 2 * s, s);
    mx.fillStyle = '#3fe08a';
    mx.fillRect(21 * s, 29 * s, 2 * s, s);
    mx.save();
    mx.translate(S.x * s, S.y * s);
    mx.rotate(S.ang);
    mx.fillStyle = '#ff6b5a';
    mx.beginPath();
    mx.moveTo(6, 0);
    mx.lineTo(-4, -4);
    mx.lineTo(-2, 0);
    mx.lineTo(-4, 4);
    mx.fill();
    mx.restore();
  }

  // ---------- 상호작용 ----------
  const say = (t, c, think) => {
    const el = $('toast');
    el.textContent = t;
    el.className = 'toast' + (think ? ' think' : '');
    el.style.borderLeftColor = think ? '' : c || 'var(--exit)';
    clearTimeout(say.h);
    say.h = setTimeout(() => (el.textContent = ''), think ? 5500 : 4500);
  };
  const hasHand = id => S.hands.includes(id);
  const take = id => {
    const i = S.hands.indexOf(id);
    if (i >= 0) S.hands[i] = null;
  };
  function addLog(k, title, text) {
    if (S.log.some(l => l.k === k)) return;
    S.log.push({ k, title, text });
    beep(880, 0.06);
    setTimeout(() => beep(1320, 0.08), 70);
  }
  function clear(x0, y0, x1, y1) {
    for (let k = 1; k < 6; k++) {
      const t = k / 6;
      if (!walk((x0 + (x1 - x0) * t) | 0, (y0 + (y1 - y0) * t) | 0)) return false;
    }
    return true;
  }
  function near() {
    const dX = Math.cos(S.ang),
      dY = Math.sin(S.ang);
    let best = null,
      bs = 1e9;
    const test = (x, y, r, obj) => {
      const rx = x - S.x,
        ry = y - S.y,
        d = Math.hypot(rx, ry);
      if (d > r) return;
      const ad = Math.abs(Math.atan2(dX * ry - dY * rx, dX * rx + dY * ry));
      if (ad > 0.38 + 0.35 / Math.max(0.4, d)) return;
      if (!clear(S.x, S.y, x, y) && d > 0.9) return;
      const sc = ad * 2 + d * 0.4;
      if (sc < bs) {
        bs = sc;
        best = obj;
      }
    };
    for (const o of OBJ) {
      if (o.av && !o.av()) continue;
      test(o.x + 0.5, o.y + 0.5, o.id === 'uvtext' ? 2.6 : 1.8, { o });
    }
    for (const it of S.floor) test(it.x, it.y, 1.5, { it });
    if (!S.cart.push) test(S.cart.x, S.cart.y, 1.5, { cart: 1 });
    return best;
  }
  function promptText() {
    const n = near();
    if (!n) return S.cart.push ? 'Q · 수레 놓기' : '';
    const k = matchMedia('(pointer:coarse)').matches ? '' : 'E · ';
    if (n.it) return k + ITEM[n.it.id] + ' 줍기';
    if (n.cart) return k + '수레 밀기';
    return k + n.o.n;
  }
  function interact() {
    if (modalOpen || S.ended || S.paused || !started) return;
    const n = near();
    if (!n) return;
    if (n.it) {
      if (S.cart.push) return say('수레를 미는 동안은 손이 없다. (Q: 수레 놓기)');
      const i = S.hands.indexOf(null);
      if (i < 0) return say('손이 가득 찼다. Q로 하나 내려놓자.');
      S.hands[i] = n.it.id;
      S.floor.splice(S.floor.indexOf(n.it), 1);
      noise(0.08, 0.06, 1600);
      beep(520, 0.05);
      say(ITEM[n.it.id] + '를 집었다.');
      ui();
      return;
    }
    if (n.cart) {
      if (S.hands.some(Boolean)) return say('양손이 비어야 수레를 밀 수 있다. (Q: 내려놓기)');
      S.cart.push = true;
      noise(0.25, 0.08, 500);
      say('수레를 민다. 바퀴가 삐걱거린다. 무거운 것 하나를 실을 수 있다.');
      ui();
      return;
    }
    act(n.o);
  }
  function drop(i) {
    if (modalOpen || S.ended || !started) return;
    if (S.cart.push) {
      S.cart.push = false;
      noise(0.15, 0.06, 500);
      say('수레를 세워 두었다.');
      ui();
      return;
    }
    if (i == null) {
      i = S.hands[1] ? 1 : S.hands[0] ? 0 : -1;
    }
    if (i < 0 || !S.hands[i]) return;
    let x = S.x + Math.cos(S.ang) * 0.6,
      y = S.y + Math.sin(S.ang) * 0.6;
    if (!walk(x | 0, y | 0)) {
      x = S.x;
      y = S.y;
    }
    S.floor.push({ id: S.hands[i], x, y });
    S.hands[i] = null;
    thud(0.06);
    ui();
  }
  const need = (t, msg) => {
    if (S.sw || S.tool !== t) {
      say(msg, 'var(--brass)');
      return false;
    }
    return true;
  };
  function act(o) {
    const id = o.id;
    if (id === 'journal') {
      if (!need('mag', '표지에 "근무 일지". 안쪽 글씨가 너무 작아 읽을 수 없다. (3: 돋보기)'))
        return;
      addLog(
        'journal',
        '근무 일지',
        '순찰 센서는 CCTV로 확인할 것. 혼자 근무하는 날은 모니터 녹화를 걸고 순찰한 뒤 재생해 확인.\n오늘 순찰 순서: C → A → D → B',
      );
      return modal(
        '근무 일지',
        '<div class="note-txt">11월 마지막 주.\n순찰 센서는 CCTV로 확인할 것.\n혼자 근무하는 날은 모니터 녹화를 걸고 로비 바닥 센서를 순찰한 뒤, 돌아와 재생해서 확인.\n\n<b>오늘 순찰 순서: C → A → D → B</b>\n\n(전시동 출입문은 순찰 확인이 끝나야 열린다)</div>',
      );
    }
    if (id === 'monitor') return monitor();
    if (id === 'map') return mapModal();
    if (id === 'hall') {
      addLog('hall', '중앙홀 안내판', '23:00 전시실 소독 가스 분사. 그 전에 모든 인원 퇴관.');
      return modal(
        '중앙홀 안내판',
        '<div class="note-txt">폐관 안내\n오늘 23:00 전 전시실 소독 가스를 분사합니다.\n그 전에 모든 인원은 퇴관해 주십시오.\n\n한 달 뒤 본관은 문을 닫습니다. 그동안 고맙습니다.</div>',
      );
    }
    if (id === 'femur') {
      if (S.cart.push && !S.cart.load) {
        S.cart.load = 'femur';
        S.femurMoved = true;
        thud(0.15);
        S.shake = 2;
        return say('끙… 대퇴골을 수레에 실었다.');
      }
      return say(
        '사람 키만 한 대퇴골. 혼자서는 들 수 없다. 수레에 실으면 옮길 수 있겠다.',
        'var(--brass)',
      );
    }
    if (o.s === 'socket') {
      const p = o.part;
      if (S.fossil[p]) return say('이미 제자리에 있다.');
      if (p === 'femur') {
        if (S.cart.push && S.cart.load === 'femur') {
          S.cart.load = null;
          S.fossil.femur = true;
          thud(0.18);
          S.shake = 3;
          say('대퇴골을 받침대에 올렸다.');
          return fossilCheck();
        }
        return say('대퇴골이 놓일 자리다. 무척 무거운 뼈일 것이다.');
      }
      if (hasHand(p)) {
        take(p);
        S.fossil[p] = true;
        thud(0.1);
        say(ITEM[p] + '를 받침대에 올렸다.');
        ui();
        return fossilCheck();
      }
      return say(ITEM[p] + '가 놓일 빈자리다.');
    }
    if (id === 'drawer') {
      if (!S.drawer) return say('잠겨 있다. 위쪽 받침대 세 곳이 비어 있다.');
      S.f.fossil = true;
      addLog('fossil', '화석실 서랍', '작은 카드: "첫째 자리 — 7"');
      return modal(
        '진열장 서랍',
        '<div class="note-txt">서랍 안에 손글씨 카드가 하나 있다.\n\n<b>첫째 자리 — 7</b>\n\n뒷면: "뼈가 다 모이면 이 녀석도 다시 일어설 수 있겠지."</div>',
      );
    }
    if (o.s === 'mineral') {
      const m = MIN[id];
      if (!S.sw && S.tool === 'mag') {
        if (id === 'm_f') S.f.fluor = true;
        mineralCheck();
        addLog(id, m.n + ' 라벨', m.n + ' — 굳기(모스 경도) ' + m.h);
        return say(`라벨: "${m.n} — 굳기 ${m.h}"`);
      }
      if (!S.sw && S.tool === 'uv')
        return say(
          m.uv === 2
            ? m.n + '… 푸르게, 눈부시게 빛난다!'
            : m.uv === 1
              ? '희미한 붉은빛이 돈다.'
              : '빛나지 않는다.',
        );
      return say('광석 아래 라벨이 있다. 글씨가 작다. (3: 돋보기)', 'var(--brass)');
    }
    if (id === 'uvtext') {
      S.f.uv = true;
      mineralCheck();
      addLog('uvtext', '광물실 바닥 형광 글씨', '둘째 = 가장 밝게 빛나는 돌의 굳기');
      return say('바닥 형광 잉크: "둘째 = 가장 밝게 빛나는 돌의 굳기"');
    }
    if (id === 'console') return consoleModal();
    if (id === 'dome') {
      if (S.dial === 3) {
        S.f.star = true;
        addLog('star', '천체관 바닥 동판', '북두칠성이 뜨자 별빛 글씨: "셋째 자리 — 2"');
        return say('별빛이 바닥에 떨어져 글씨가 떠올랐다: "셋째 — 2"');
      }
      return say('바닥에 박힌 동판. 천장을 올려다보자. 어떤 별이 떠 있지?', null, true);
    }
    if (id === 'splaque') {
      addLog(
        'splaque',
        '천체관 명판',
        '관장이 가장 사랑한 별 — 국자 모양의 일곱 별. 그 별이 뜨면 바닥을 보라.',
      );
      return modal(
        '명판',
        '<div class="note-txt">관장이 가장 사랑한 별\n<b>국자 모양의 일곱 별</b>\n\n그 별이 뜨면, 바닥을 보라.</div>',
      );
    }
    if (ANI[id]) {
      const a = ANI[id];
      if (!S.sw && S.tool === 'steth') {
        if (id === 'owl') S.f.owl = true;
        animalCheck();
        addLog(id, a.n + ' 심장 장치', '쿵 × ' + a.b);
        for (let i = 0; i < a.b; i++) setTimeout(() => thud(0.15), i * 330);
        return say(`${a.n} 가슴의 장치… 쿵, 쿵 — ${a.b}번`);
      }
      return say(`박제된 ${a.n}. 가슴에 작은 장치가 달려 있다. (4: 청진기)`, 'var(--brass)');
    }
    if (id === 'aplaque') {
      S.f.ap = true;
      animalCheck();
      addLog(
        'aplaque',
        '박제 동물실 안내문',
        '심장 체험: 청진기를 대 보세요. 연필 낙서: "넷째 — 날개 가진 밤 사냥꾼의 심장"',
      );
      return modal(
        '안내문',
        '<div class="note-txt">심장 체험 — 동물 가슴에 청진기를 대 보세요.\n\n아래 연필 낙서:\n<b>"넷째 — 날개 가진 밤 사냥꾼의 심장"</b></div>',
      );
    }
    if (id === 'crack') {
      if (!need('mag', '구겨진 쪽지가 끼어 있다. 글씨가 작아 읽기 어렵다. (3: 돋보기)')) return;
      S.f.memo = true;
      addLog('memo', '관장의 쪽지', MEMO);
      return modal('구겨진 쪽지', `<div class="note-txt">${esc(MEMO)}</div>`);
    }
    if (id === 'safe') {
      if (S.safeOpen) return say('금고는 비어 있다.');
      if (S.safeUnlocked)
        return say('숫자 잠금은 풀렸다. 양쪽 벽의 열쇠를 함께 돌려야 문이 열린다.');
      return keypad();
    }
    if (id === 'desk2')
      return say('책상 위 액자: 1979년 개관식 사진. 맨 앞줄 젊은 남자가 웃고 있다.', null, true);
    if (id === 'panel') {
      if (S.card) return say('패널: "좌우 비상 레버를 동시에 당기시오."');
      if (hasHand('card')) {
        take('card');
        S.card = true;
        beep(700, 0.2);
        ui();
        return say('카드를 넣었다. 패널: "좌우 비상 레버를 동시에 당기시오."');
      }
      return say('카드 투입구: "비상 해제 카드를 넣으시오."');
    }
    if (id === 'A' || id === 'B' || id === 'L' || id === 'R') return hold(id);
  }
  function fossilCheck() {
    if (S.fossil.skull && S.fossil.rib && S.fossil.femur && !S.drawer) {
      S.drawer = true;
      setTimeout(() => {
        beep(980, 0.3, 'triangle');
        S.shake = 2;
        say('딸깍 — 진열장 아래 서랍이 열렸다.');
      }, 600);
    }
    ui();
  }
  function mineralCheck() {
    if (S.f.uv && S.f.fluor) S.f.mineral = true;
  }
  function animalCheck() {
    if (S.f.owl && S.f.ap) S.f.animal = true;
  }
  function hold(id) {
    const grp = id === 'A' || id === 'B' ? 'safe' : 'gate';
    if (grp === 'safe' && S.safeOpen) return say('금고는 이미 열렸다.');
    if (grp === 'gate' && !S.card)
      return say('레버가 잠겨 있다. 가운데 패널에 무언가를 넣어야 할 것 같다.');
    if (S.held[id] > S.t) return say('이미 돌아가 있다.');
    const bi = S.hands.indexOf('brace');
    if (bi >= 0) {
      S.hands[bi] = null;
      S.held[id] = S.t + 10000;
      S.brace = { at: id, until: S.t + 10000 };
      noise(0.15, 0.08, 1200);
      thud(0.1);
      say(OB[id].n + '를 버팀쇠로 고정했다 — 10초!', 'var(--warn)');
    } else {
      S.held[id] = S.t + 1500;
      noise(0.12, 0.06, 2000);
      say(
        '돌렸다… 손을 떼자 스르륵 되돌아간다. 혼자선 양쪽을 동시에 잡을 수 없다.',
        'var(--brass)',
      );
    }
    ui();
    holdCheck();
  }
  function releaseBrace() {
    if (!S.brace) return;
    const o = OB[S.brace.at];
    S.floor.push({ id: 'brace', x: o.x + (o.x < 10 ? 0.9 : 0.1), y: o.y + 0.5 });
    S.held[S.brace.at] = 0;
    S.brace = null;
  }
  function holdCheck() {
    const t = S.t;
    if (!S.safeOpen && S.held.A > t && S.held.B > t) {
      if (!S.safeUnlocked) return say('두 열쇠가 함께 돌았지만, 숫자 잠금이 먼저다.');
      S.safeOpen = true;
      releaseBrace();
      S.floor.push({ id: 'card', x: 4.5, y: 16.5 });
      thud(0.2);
      S.shake = 4;
      beep(520, 0.3, 'triangle');
      setTimeout(() => beep(780, 0.4, 'triangle'), 200);
      say('철컥 — 금고 문이 열렸다! 안에 카드 한 장.');
      ui();
    }
    if (S.card && S.held.L > t && S.held.R > t) win();
  }

  // ---------- 모달 ----------
  function modal(t, html, btns = [], noClose = false) {
    modalOpen = true;
    keys = {};
    try {
      document.exitPointerLock && document.pointerLockElement && document.exitPointerLock();
    } catch (e) {}
    $('mT').textContent = t;
    $('mB').innerHTML = html;
    const a = $('mA');
    a.innerHTML = '';
    for (const b of noClose ? btns : [...btns, { l: '닫기', f: close }]) {
      const el = document.createElement('button');
      el.textContent = b.l;
      if (b.pri) el.className = 'pri';
      el.onclick = b.f;
      a.appendChild(el);
    }
    $('modal').classList.add('on');
    setTimeout(() => a.querySelector('button')?.focus(), 30);
  }
  function close() {
    modalOpen = false;
    $('modal').classList.remove('on');
  }
  function monitor() {
    const st = S.rec.on
      ? `<p><b style="color:var(--warn)">● 녹화 중 — ${Math.ceil((S.rec.until - S.t) / 1000)}초 남음</b></p>`
      : S.tape
        ? `<p>녹화 테이프 있음 (${S.tape.length}회 감지)</p>`
        : '<p>녹화 테이프 없음</p>';
    modal(
      'CCTV 모니터',
      `<p>로비 바닥 센서 A·B·C·D가 화면에 보인다. 하지만 여기 서서는 센서를 밟을 수 없다.</p>${st}`,
      [
        {
          l: '녹화 시작 (40초)',
          pri: 1,
          f: () => {
            S.rec = { on: true, until: S.t + 40000, seq: [] };
            S.tape = null;
            beep(900, 0.15);
            close();
            say('● 녹화 시작 — 40초 안에 로비 센서를 밟자', 'var(--warn)');
          },
        },
        { l: '녹화 재생', f: playTape },
      ],
    );
  }
  function playTape() {
    if (S.rec.on) return say('아직 녹화 중이다.');
    if (!S.tape) return $('mB').insertAdjacentHTML('beforeend', '<p>재생할 녹화가 없다.</p>');
    const seq = S.tape.join(' → ') || '(아무것도 밟지 않음)';
    const ok = S.tape.join('') === 'CADB';
    $('mB').innerHTML =
      `<p>재생: <b>${esc(seq)}</b></p>` +
      (ok
        ? '<p style="color:var(--exit)">순찰 확인 완료. 전시동 출입문 잠금 해제.</p>'
        : '<p style="color:var(--warn)">순찰 순서 불일치.</p>');
    if (ok && !S.door) {
      S.door = true;
      S.shake = 5;
      thud(0.2);
      noise(1.6, 0.07, 300);
      setTimeout(() => beep(990, 0.3, 'triangle'), 900);
      addLog('door', 'CCTV', '순찰 확인 완료 — 전시동 출입문 열림');
      say('쿠르릉 — 로비 북쪽 전시동 출입문이 올라간다.');
    }
  }
  function mapModal() {
    const sc = 6;
    let s = `<svg viewBox="0 0 ${MW * sc} ${MH * sc}" style="width:100%;background:#050909;border-radius:8px">`;
    for (const r of ROOMS)
      s += `<rect x="${r.x1 * sc}" y="${r.y1 * sc}" width="${(r.x2 - r.x1 + 1) * sc}" height="${(r.y2 - r.y1 + 1) * sc}" fill="#1b2a28" stroke="#3a5450"/><text x="${((r.x1 + r.x2 + 1) / 2) * sc}" y="${((r.y1 + r.y2 + 1) / 2) * sc + 4}" fill="#d6a948" font-size="11" text-anchor="middle">${r.n}</text>`;
    s += `<rect x="${21 * sc}" y="${21 * sc}" width="${2 * sc}" height="${sc}" fill="${S.door ? '#3fe08a' : '#6b5532'}"/><rect x="${21 * sc}" y="${29 * sc}" width="${2 * sc}" height="${sc}" fill="#3fe08a"/><circle cx="${S.x * sc}" cy="${S.y * sc}" r="4" fill="#ff6b5a"/></svg>`;
    modal(
      '관내 안내도',
      s + '<p class="sample">빨간 점이 현재 위치. 초록 칸은 정문, 갈색 칸은 전시동 출입문.</p>',
    );
  }
  function keypad() {
    let v = '';
    const draw = () => {
      $('kd').textContent = (v + '____').slice(0, 4);
    };
    modal(
      '금고 — 숫자 잠금',
      `<p>네 자리. 위에 작은 각인: "첫째부터 뼈 · 돌 · 별 · 심장"</p><div class="disp" id="kd">____</div><div class="keys" id="kk"></div>`,
      [
        {
          l: '확인',
          pri: 1,
          f: () => {
            if (v === '7425') {
              S.safeUnlocked = true;
              beep(880, 0.2, 'triangle');
              close();
              ui();
              say('숫자 잠금 해제. 그런데 문이 꿈쩍 않는다. 양쪽 벽에 열쇠 구멍이 있다.');
            } else {
              beep(150, 0.25, 'square', 0.05);
              v = '';
              draw();
              $('kd').style.color = 'var(--warn)';
              setTimeout(() => $('kd') && ($('kd').style.color = ''), 400);
            }
          },
        },
      ],
    );
    const kk = $('kk');
    for (const k of ['1', '2', '3', '4', '5', '6', '7', '8', '9', '지움', '0', '←']) {
      const b = document.createElement('button');
      b.textContent = k;
      b.onclick = () => {
        if (k === '지움') v = '';
        else if (k === '←') v = v.slice(0, -1);
        else if (v.length < 4) v += k;
        beep(600, 0.04);
        draw();
      };
      kk.appendChild(b);
    }
  }
  function consoleModal() {
    const r = () => {
      $('mB').innerHTML =
        `<p>투영기 번호를 고른다. 이름표는 떨어져 나갔다. 닫고 천장을 올려다보자.</p><div class="disp">${S.dial}</div><div class="keys"><button id="dm">◀</button><span></span><button id="dp">▶</button></div>`;
      $('dm').onclick = () => {
        S.dial = S.dial === 1 ? 6 : S.dial - 1;
        buildCeil();
        beep(500, 0.05);
        r();
      };
      $('dp').onclick = () => {
        S.dial = S.dial === 6 ? 1 : S.dial + 1;
        buildCeil();
        beep(500, 0.05);
        r();
      };
    };
    modal('투영기 조작대', '');
    r();
  }
  function notebook() {
    const items =
      S.log
        .map(l => `<li><b>${esc(l.title)}</b>${esc(l.text).replace(/\n/g, '<br>')}</li>`)
        .join('') || '<li>아직 기록이 없다. 읽거나 들은 것은 여기 자동으로 붙는다.</li>';
    modal(
      '수첩',
      `<ul class="log">${items}</ul><label for="memo" class="sample">내 메모</label><textarea id="memo">${esc(S.memo)}</textarea>`,
    );
    $('memo').oninput = e => (S.memo = e.target.value);
  }
  function target() {
    if (!S.door) return 'p1';
    if (!S.safeUnlocked) {
      for (const k of ['fossil', 'mineral', 'star', 'animal']) if (!S.f[k]) return k;
      return 'safe';
    }
    return S.safeOpen ? 'final' : 'keys';
  }
  function hintModal() {
    const k = target(),
      n = S.tier[k] || 0;
    const list = HINT[k]
      .slice(0, n)
      .map((h, i) => `<li><b>${['어디를', '무엇을', '답'][i]}</b>${esc(h)}</li>`)
      .join('');
    modal(
      '힌트 — ' + TNAME[k],
      (list
        ? `<ul class="log">${list}</ul>`
        : '<p>지금 막힌 곳에 대한 힌트를 3단계(어디를 → 무엇을 → 답)로 받을 수 있다.</p>') +
        `<p class="sample">남은 힌트 토큰 ${S.tokens}개.</p>`,
      n < 3 && S.tokens > 0
        ? [
            {
              l: '토큰 쓰기',
              pri: 1,
              f: () => {
                S.tokens--;
                S.used++;
                S.tier[k] = n + 1;
                ui();
                hintModal();
              },
            },
          ]
        : [],
    );
  }

  // ---------- 끝 ----------
  const fmt = ms => {
    ms = Math.max(0, ms);
    const s = Math.floor(ms / 1000);
    return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
  };
  function win() {
    S.ended = true;
    releaseBrace();
    S.shake = 6;
    noise(2.4, 0.1, 250);
    thud(0.2);
    setTimeout(() => beep(392, 0.4, 'triangle'), 1200);
    setTimeout(() => beep(523, 0.4, 'triangle'), 1450);
    setTimeout(() => beep(784, 0.8, 'triangle'), 1700);
    setTimeout(() => {
      const t = S.t,
        m = S.f.memo;
      const title = S.failed
        ? '가스 냄새를 맡은 사람'
        : S.used === 0 && t < 40 * 60000
          ? '어둠을 꿰뚫은 사람'
          : m
            ? '마지막 관람객'
            : S.used === 0
              ? '혼자서 해낸 사람'
              : '무사히 나온 사람';
      const story = m
        ? '셔터가 올라가자 밤공기가 밀려 들어왔다. 정문 앞 벤치에 관장이 앉아 있었다.\n"끝까지 둘러봐 줬네요."\n소독 가스 같은 건 없었다. 다음 달이면 사라질 박물관의, 마지막 관람이었다.'
        : '셔터가 올라가자 밤공기가 밀려 들어왔다. 경비실 무전기에서 누군가의 목소리가 들렸다. "수고했어요."\n셔터가 왜 내려갔는지는 끝내 알 수 없었다.';
      modal(
        '탈출',
        `<div class="note-txt">${esc(story)}</div><div class="title">${esc(title)}</div><dl class="stats"><dt>걸린 시간</dt><dd>${fmt(t)}${S.failed ? ' (시간 초과)' : ''}</dd><dt>힌트 사용</dt><dd>${S.used} / 3</dd><dt>수첩 기록</dt><dd>${S.log.length}개</dd><dt>관장의 쪽지</dt><dd>${m ? '찾음' : '못 찾음'}</dd></dl>`,
        [
          {
            l: '처음부터',
            pri: 1,
            f: () => {
              close();
              reset();
            },
          },
        ],
        true,
      );
    }, 3200);
  }
  function timeUp() {
    S.paused = true;
    noise(3, 0.12, 2500);
    modal(
      '23:00 — 가스 분사',
      '<p>쉬이이익— 환기구에서 하얀 연기가 흘러나온다.</p><p class="sample">이어서 하면 기록은 "시간 초과"로 남습니다.</p>',
      [
        {
          l: '이어서 하기',
          pri: 1,
          f: () => {
            S.failed = true;
            S.paused = false;
            close();
          },
        },
        {
          l: '처음부터',
          f: () => {
            close();
            reset();
          },
        },
      ],
      true,
    );
  }

  // ---------- 루프 ----------
  function walk(tx, ty) {
    if (tx < 0 || ty < 0 || tx >= MW || ty >= MH) return false;
    const c = G[ty][tx];
    return c === '.' || (c === 'D' && S.doorAnim >= 1) || (c === 'G' && S.gate >= 1);
  }
  function free(x, y) {
    const r = 0.22;
    for (const [a, b] of [
      [-r, -r],
      [r, -r],
      [-r, r],
      [r, r],
    ])
      if (!walk(Math.floor(x + a), Math.floor(y + b))) return false;
    return true;
  }
  function roomTitle(r) {
    $('rtN').textContent = r.n;
    $('rtS').textContent = r.s;
    const el = $('rt');
    el.classList.add('on');
    clearTimeout(roomTitle.h);
    roomTitle.h = setTimeout(() => el.classList.remove('on'), 1800);
  }
  let look = { x: 0, y: 0 },
    mv = { x: 0, y: 0 };
  function update(dt) {
    if (S.shake > 0) S.shake = Math.max(0, S.shake - dt * 0.01);
    if (S.door && S.doorAnim < 1) S.doorAnim = Math.min(1, S.doorAnim + dt / 1600);
    if (S.ended && S.gate < 1) S.gate = Math.min(1, S.gate + dt / 2200);
    S.ang += look.x;
    S.pitch = Math.max(-H * 0.45, Math.min(H * 0.45, S.pitch - look.y));
    look.x = look.y = 0;
    if (!started || S.ended || S.paused) return;
    S.t += dt;
    const rem = LIMIT - S.t;
    if (!S.failed && S.t >= LIMIT) return timeUp();
    for (let i = S.ann; i < ANN.length; i++)
      if (rem <= ANN[i][0] * 60000) {
        S.ann = i + 1;
        beep(520, 0.3, 'triangle', 0.04);
        setTimeout(() => beep(415, 0.4, 'triangle', 0.04), 300);
        say('스피커: "' + ANN[i][1] + '"', 'var(--warn)');
        break;
      }
    if (!S.failed && rem < 5 * 60000) {
      S.beat -= dt;
      if (S.beat <= 0) {
        S.beat = rem < 60000 ? 600 : 900;
        thud(0.09);
        setTimeout(() => thud(0.06), 160);
      }
    }
    if (S.sw && S.t >= S.sw.until) {
      S.tool = S.sw.to;
      S.sw = null;
      noise(0.05, 0.05, 3000);
      ui();
    }
    if (S.rec.on && S.t >= S.rec.until) {
      S.rec.on = false;
      S.tape = S.rec.seq.slice();
      say('녹화가 끝났다. 경비실 모니터로 돌아가 재생하자.');
      beep(500, 0.2);
    }
    if (S.brace && S.t >= S.brace.until) {
      releaseBrace();
      thud(0.08);
      say('버팀쇠가 툭 떨어졌다.', 'var(--brass)');
      ui();
    }
    S.moving = false;
    if (!modalOpen) {
      if (keys.tl) S.ang -= dt * 0.0026;
      if (keys.tr) S.ang += dt * 0.0026;
      let f = (keys.up ? 1 : 0) - (keys.down ? 1 : 0) + mv.y,
        s = (keys.right ? 1 : 0) - (keys.left ? 1 : 0) + mv.x;
      const l = Math.hypot(f, s);
      if (l > 0.05) {
        if (l > 1) {
          f /= l;
          s /= l;
        }
        const dX = Math.cos(S.ang),
          dY = Math.sin(S.ang),
          vx = dX * f - dY * s,
          vy = dY * f + dX * s,
          sp = ((S.cart.push ? 1.9 : 2.6) * dt) / 1000;
        if (free(S.x + vx * sp, S.y)) S.x += vx * sp;
        if (free(S.x, S.y + vy * sp)) S.y += vy * sp;
        S.moving = true;
        S.bob += dt * 0.011;
        S.step -= dt;
        if (S.step <= 0) {
          S.step = S.cart.push ? 440 : 380;
          noise(0.04, 0.035, 650 + Math.random() * 300);
          if (S.cart.push && Math.random() < 0.35)
            beep(1800 + Math.random() * 400, 0.05, 'sine', 0.008);
        }
      }
    }
    if (S.cart.push) {
      S.cart.x = S.x + Math.cos(S.ang) * 0.75;
      S.cart.y = S.y + Math.sin(S.ang) * 0.75;
    }
    const tx = S.x | 0,
      ty = S.y | 0,
      p = PL.find(q => q.x === tx && q.y === ty);
    if (p && S.lastPlate !== p.l) {
      S.lastPlate = p.l;
      S.flash[p.l] = S.t + 800;
      beep(S.rec.on ? 700 : 300, 0.08, 'square', 0.03);
      if (S.rec.on) S.rec.seq.push(p.l);
      else
        say('딸깍. 센서 ' + p.l + '가 반응했지만, 아무도 모니터를 보고 있지 않다.', 'var(--brass)');
    }
    if (!p) S.lastPlate = null;
    const r = roomAt(S.x, S.y);
    if (r && r !== S.room) {
      S.room = r;
      S.seen[r.n] = S.seen[r.n] || 1;
      if (r.t) {
        roomTitle(r);
        if (S.seen[r.n] === 1) {
          S.seen[r.n] = 2;
          setTimeout(() => say(r.t, null, true), 900);
        }
      }
    }
    holdCheck();
  }
  function ui() {
    if (!S) return;
    const rem = LIMIT - S.t;
    const tm = $('time');
    tm.textContent = S.failed ? '+' + fmt(S.t - LIMIT) : fmt(rem);
    tm.classList.toggle('low', S.failed || rem < 5 * 60000);
    document.querySelectorAll('.tool').forEach(b => {
      b.setAttribute('aria-pressed', String(!S.sw && S.tool === b.dataset.t));
      b.classList.toggle('sw', !!S.sw && S.sw.to === b.dataset.t);
    });
    [0, 1].forEach(i => {
      const h = $('h' + i),
        v = S.cart.push ? '수레' : S.hands[i] ? ITEM[S.hands[i]] : '빈손';
      if (h.textContent !== v) h.textContent = v;
      h.classList.toggle('full', S.cart.push || !!S.hands[i]);
    });
    const rc = S.rec.on
      ? '● 녹화 ' + Math.ceil((S.rec.until - S.t) / 1000) + '초'
      : S.brace
        ? '버팀쇠 ' + Math.ceil((S.brace.until - S.t) / 1000) + '초'
        : '';
    if ($('rec').textContent !== rc) $('rec').textContent = rc;
    $('hintBtn').textContent = '힌트 ' + S.tokens;
    const pt = started && !modalOpen && !S.ended ? promptText() : '';
    if ($('prompt').textContent !== pt) $('prompt').textContent = pt;
    $('cross').classList.toggle('on', !!pt && pt !== 'Q · 수레 놓기');
    goal();
    $('lock').hidden = !started || modalOpen || S.ended || !!document.pointerLockElement || coarse;
  }
  function setTool(t) {
    if (modalOpen || S.ended || !started) return;
    if ((S.sw && S.sw.to === t) || (!S.sw && S.tool === t)) return;
    S.sw = { to: t, until: S.t + 2000 };
    noise(0.1, 0.05, 1500);
    ui();
  }
  function loop(ts) {
    const dt = Math.min(50, ts - (last || ts));
    last = ts;
    update(dt);
    render();
    minimap();
    ui();
    requestAnimationFrame(loop);
  }

  // ---------- 입력 ----------
  const coarse = matchMedia('(pointer:coarse)').matches;
  const KM = {
    KeyW: 'up',
    ArrowUp: 'up',
    KeyS: 'down',
    ArrowDown: 'down',
    KeyA: 'left',
    KeyD: 'right',
    ArrowLeft: 'tl',
    ArrowRight: 'tr',
  };
  addEventListener('keydown', e => {
    if (e.target.tagName === 'TEXTAREA') return;
    if (e.code === 'Escape' && modalOpen && !S.paused && !S.ended) {
      close();
      return;
    }
    if (!started) return;
    if (KM[e.code]) {
      keys[KM[e.code]] = true;
      e.preventDefault();
      return;
    }
    if (modalOpen) return;
    if (e.code === 'KeyE' || e.code === 'Space') {
      e.preventDefault();
      interact();
    } else if (e.code === 'KeyQ') drop();
    else if (e.code === 'KeyN') notebook();
    else if (e.code === 'KeyH') hintModal();
    else {
      const t = { Digit1: 'flash', Digit2: 'uv', Digit3: 'mag', Digit4: 'steth' }[e.code];
      if (t) setTool(t);
    }
  });
  addEventListener('keyup', e => {
    if (KM[e.code]) keys[KM[e.code]] = false;
  });
  addEventListener('blur', () => (keys = {}));
  // 마우스
  let drag = null;
  cv.addEventListener('mousedown', e => {
    if (!started || modalOpen || coarse) return;
    if (document.pointerLockElement === cv) {
      interact();
      return;
    }
    drag = { x: e.clientX, y: e.clientY, moved: 0 };
  });
  addEventListener('mousemove', e => {
    if (document.pointerLockElement === cv) {
      look.x += e.movementX * 0.0024;
      look.y += e.movementY * 0.0024 * H * 0.9;
      return;
    }
    if (drag) {
      const dx = e.clientX - drag.x,
        dy = e.clientY - drag.y;
      drag.moved += Math.abs(dx) + Math.abs(dy);
      drag.x = e.clientX;
      drag.y = e.clientY;
      look.x += dx * 0.005;
      look.y += dy * 0.005 * H * 0.9;
    }
  });
  addEventListener('mouseup', () => {
    if (!drag) return;
    const d = drag;
    drag = null;
    if (d.moved < 6 && started && !modalOpen) {
      try {
        const p = cv.requestPointerLock && cv.requestPointerLock();
        if (p && p.catch) p.catch(() => interact());
      } catch (e) {
        interact();
      }
    }
  });
  document.addEventListener('pointerlockchange', ui);
  // 터치: 왼쪽 = 이동 스틱, 오른쪽 = 둘러보기
  const tch = {};
  cv.addEventListener(
    'touchstart',
    e => {
      if (!started || modalOpen) return;
      e.preventDefault();
      for (const t of e.changedTouches) {
        const left = t.clientX < innerWidth * 0.45;
        tch[t.identifier] = {
          left,
          x0: t.clientX,
          y0: t.clientY,
          x: t.clientX,
          y: t.clientY,
          moved: 0,
          t0: performance.now(),
        };
        if (left) {
          const s = $('stick');
          s.style.display = 'block';
          s.style.left = t.clientX + 'px';
          s.style.top = t.clientY + 'px';
          s.firstElementChild.style.transform = '';
        }
      }
    },
    { passive: false },
  );
  cv.addEventListener(
    'touchmove',
    e => {
      e.preventDefault();
      for (const t of e.changedTouches) {
        const k = tch[t.identifier];
        if (!k) continue;
        const dx = t.clientX - k.x,
          dy = t.clientY - k.y;
        k.moved += Math.abs(dx) + Math.abs(dy);
        k.x = t.clientX;
        k.y = t.clientY;
        if (k.left) {
          let vx = (t.clientX - k.x0) / 45,
            vy = (t.clientY - k.y0) / 45;
          const l = Math.hypot(vx, vy);
          if (l > 1) {
            vx /= l;
            vy /= l;
          }
          mv.x = vx;
          mv.y = -vy;
          $('stick').firstElementChild.style.transform = `translate(${vx * 30}px,${vy * 30}px)`;
        } else {
          look.x += dx * 0.006;
          look.y += dy * 0.006 * H * 0.9;
        }
      }
    },
    { passive: false },
  );
  const tend = e => {
    for (const t of e.changedTouches) {
      const k = tch[t.identifier];
      if (!k) continue;
      delete tch[t.identifier];
      if (k.left) {
        mv.x = mv.y = 0;
        $('stick').style.display = 'none';
      } else if (k.moved < 10 && performance.now() - k.t0 < 300) interact();
    }
  };
  cv.addEventListener('touchend', tend);
  cv.addEventListener('touchcancel', tend);
  $('bE').onclick = () => interact();
  $('bQ').onclick = () => drop();
  document.querySelectorAll('.tool').forEach(b => (b.onclick = () => setTool(b.dataset.t)));
  $('h0').onclick = () => drop(0);
  $('h1').onclick = () => drop(1);
  $('noteBtn').onclick = () => started && !modalOpen && notebook();
  $('hintBtn').onclick = () => started && !modalOpen && hintModal();
  $('fsBtn').onclick = () => {
    try {
      const d = document;
      if (d.fullscreenElement) d.exitFullscreen();
      else
        d.documentElement
          .requestFullscreen()
          .catch(() => say('이 화면에서는 전체 화면을 쓸 수 없다.'));
    } catch (e) {
      say('이 화면에서는 전체 화면을 쓸 수 없다.');
    }
  };
  $('go').onclick = () => {
    try {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      ambient();
    } catch (e) {
      ac = null;
    }
    started = true;
    $('start').classList.remove('on');
    noise(0.1, 0.08, 2500);
    beep(1200, 0.05);
    if (!coarse) {
      try {
        const p = cv.requestPointerLock && cv.requestPointerLock();
        if (p && p.catch) p.catch(() => {});
      } catch (e) {}
    }
    setTimeout(
      () => say('딸깍. 손전등이 켜졌다. 정문 셔터는 내려가 있다… 경비실로 가 보자.', null, true),
      500,
    );
  };
  new ResizeObserver(() => alloc()).observe(cv);
  reset();
  alloc();
  requestAnimationFrame(loop);
})();
