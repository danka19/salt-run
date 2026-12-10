// Units: track units, seconds and fuel units. The timer and simulation share one step.
export const STEP = 1 / 60;
export const MAX_FRAME_SECONDS = 0.1;
export const AXLE_HALF_SPACING = 19;

export const ECONOMY = Object.freeze({
  basicCapacity: 31,
  upgradedCapacity: 43,
  tankPrice: 100,
  finishReward: 167,
});

export const DRIVE = Object.freeze({
  maxSpeed: 166,
  acceleration: 410,
  coastingDeceleration: 68,
  coastBrakeFullSpeed: 72,
  rollingDrag: 0.27,
  poweredFuelRate: 1,
  coastFuelRate: 0.30,
});

export const SURFACES = Object.freeze({
  salt: Object.freeze({ lowSpeedSlip: 0, speedForFullTraction: 1, drag: 0, speedDrag: 0, restitution: 0, fuelRate: DRIVE.poweredFuelRate }),
  sand: Object.freeze({
    speedForFullTraction: 155,
    lowSpeedSlip: 330,
    drag: 40,
    speedDrag: 0.56,
    fuelRate: 1.65,
    restitution: 0,
  }),
  washboard: Object.freeze({
    lowSpeedSlip: 0,
    speedForFullTraction: 1,
    drag: 26,
    speedDrag: 0,
    restitution: 0.72,
    fuelRate: DRIVE.poweredFuelRate,
  }),
});

export const BODY = Object.freeze({
  maxSpeed: DRIVE.maxSpeed,
  maxReverseSpeed: 82,
  gravity: 350,
  airDrag: 0.08,
  normalSample: 1,
  invertedCosine: -0.2,
  roofHeight: 38,
  inverseInertia: 1 / 560,
  contactPasses: 3,
  contactCorrection: 0.69,
  maximumDrivableGrade: 2.8,
  restitutionThreshold: 72,
  maxWallCorrection: 4,
  airRotationalRetention: 0.997,
  groundRotationalRetention: 0.78,


});