const SUPABASE_URL = "https://soukjoyqpxfhipsiureo.supabase.co";
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InNvdWtqb3lxcHhmaGlwc2l1cmVvIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTc1MTQ1NjAsImV4cCI6MjExMzA5MDU2MH0.9wc2-23wsJKupxMkjEd-FCW8HP_NqU8R6MMDm0XuS-U";
const STORAGE_KEY = "cflh_system_v1";

const ALL_MONTHS = [
  "2026-02", "2026-03", "2026-04", "2026-05", "2026-06", "2026-07",
  "2026-08", "2026-09", "2026-10", "2026-11", "2026-12"
];

const MONTH_LABELS = {
  "2026-02": "Feb", "2026-03": "Mar", "2026-04": "Abr", "2026-05": "May",
  "2026-06": "Jun", "2026-07": "Jul", "2026-08": "Ago", "2026-09": "Sep",
  "2026-10": "Oct", "2026-11": "Nov", "2026-12": "Dic"
};
const SEASON_START_MONTH = "02"; 
const SEASON_END_MONTH = "12";   

const SHORT_MONTH_NAMES = {
  "01": "Ene", "02": "Feb", "03": "Mar", "04": "Abr",
  "05": "May", "06": "Jun", "07": "Jul", "08": "Ago",
  "09": "Sep", "10": "Oct", "11": "Nov", "12": "Dic"
};

const CATEGORIES_ORDER = [
  "Primera División",
  "Reserva",
  "4ta División",
  "5ta División",
  "6ta División",
  "7ma División",
  "8va División",
  "9na División",
  "Infantiles"
];

function getActiveSeasonYear() {
  return String(state?.activeYear || new Date().getFullYear());
}

function buildSeasonMonths(year = getActiveSeasonYear()) {
  const months = [];
  for (let m = Number(SEASON_START_MONTH); m <= Number(SEASON_END_MONTH); m++) {
    months.push(`${year}-${String(m).padStart(2, "0")}`);
  }
  return months;
}

function getMonthLabel(ym) {
  const [, mm] = String(ym).split("-");
  return SHORT_MONTH_NAMES[mm] || ym;
}

function getCurrentCutoffYm(year = getActiveSeasonYear()) {
  const now = new Date();
  const realYear = String(now.getFullYear());
  const realYm = `${realYear}-${String(now.getMonth() + 1).padStart(2, "0")}`;

  if (year > realYear) return `${year}-01`;
  if (year < realYear) return `${year}-${SEASON_END_MONTH}`;
  return realYm;
}

const INITIAL_DATA = {
  users: [
    {
      id: "usr-1",
      name: "Administrador del Sistema",
      email: "luisbuceta3@gmail.com",
      password: "Ljb030699",
      role: "SYSADMIN",
      active: true
    },
    {
      id: "usr-2",
      name: "Autoridades C.F.L.H.",
      email: "admin@cflh.com.ar",
      password: "1234",
      role: "AUTHORITY",
      active: true
    },
    {
      id: "usr-3",
      name: "Coordinación General",
      email: "coord@cflh.com.ar",
      password: "1234",
      role: "COORDINATOR",
      active: true
    }
  ],
  players: [
    {
      id: "p-1",
      name: "Lucas Pereyra",
      dni: "40111222",
      category: "Primera División",
      scholarship: false,
      medicalFit: true,
      quotas: {
        "2026-03": "PAID", "2026-04": "PAID", "2026-05": "PAID",
        "2026-06": "PAID", "2026-07": "PAID", "2026-08": "PAID",
        "2026-09": "PAID", "2026-10": "PAID", "2026-11": "PAID",
        "2026-12": "PAID"
      },
      injuries: []
    },
    {
      id: "p-2",
      name: "Mateo Sosa",
      dni: "42333444",
      category: "5ta División",
      scholarship: true,
      medicalFit: true,
      quotas: {
        "2026-03": "PENDING", "2026-04": "PENDING", "2026-05": "PENDING",
        "2026-06": "PENDING", "2026-07": "PENDING", "2026-08": "PENDING",
        "2026-09": "PENDING", "2026-10": "PENDING", "2026-11": "PENDING",
        "2026-12": "PENDING"
      },
      injuries: []
    },
    {
      id: "p-3",
      name: "Tomás Fernández",
      dni: "44555666",
      category: "Reserva",
      scholarship: false,
      medicalFit: true,
      quotas: {
        "2026-03": "PAID", "2026-04": "PAID", "2026-05": "PAID",
        "2026-06": "PENDING", "2026-07": "PENDING", "2026-08": "PENDING",
        "2026-09": "PENDING", "2026-10": "PENDING", "2026-11": "PENDING",
        "2026-12": "PENDING"
      },
      injuries: [
        {
          id: "inj-101",
          type: "Esguince de tobillo derecho",
          startDate: "2026-06-05",
          dischargeDate: "2026-08-20"
        }
      ]
    }
  ],
  standings: [
    { pos: 1, club: "Centro Fomento Los Hornos", pts: 28, pj: 12, pg: 9, pe: 1, pp: 2, dif: 14 },
    { pos: 2, club: "Everton", pts: 25, pj: 12, pg: 8, pe: 1, pp: 3, dif: 11 },
    { pos: 3, club: "Asociación Coronel Brandsen", pts: 22, pj: 12, pg: 7, pe: 1, pp: 4, dif: 7 },
    { pos: 4, club: "Peñarol Infantil", pts: 19, pj: 12, pg: 6, pe: 1, pp: 5, dif: 3 }
  ]
};
