"use strict";

// 속도와 크기는 면적이 600 × 600인 게임 영역을 기준으로 합니다.
const SETTINGS = {
  mosquito: {
    speed: 350,          // 1초에 움직일 수 있는 최대 거리
    radius: 11,          // 몸통의 충돌 반경
    touchOffset: 54,     // 손가락과 모기 사이의 거리 (CSS 픽셀)
  },
  hands: {
    size: 0.85,          // 손바닥 그림과 충돌 범위의 크기 배율
    initialSpeed: 112,   // 게임 시작 시 초당 이동 거리
    speedGain: 2.15,    // 생존 1초마다 증가하는 이동 속도
    maxSpeed: 315,
    speedVariation: 0.07, // 손바닥마다 최대 7% 속도 차이
    spawnDistance: 205,   // 모기와 새 손바닥 중심 사이의 최소 거리
    spawnGap: 0.3,        // 손바닥을 연달아 생성할 때 필요한 최소 간격 (초)
    countByTime: [        // [생존 시간 (초), 등장하는 손바닥 수]
      [0, 1],
      [10, 2],
      [20, 3],
      [30, 4],
      [40, 5],
      [50, 6],
      [60, 7],
      [70, 8],
    ],
  },
};