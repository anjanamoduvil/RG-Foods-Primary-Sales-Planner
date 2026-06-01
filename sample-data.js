const DEFAULT_RATES = {
  "2L": 2400.00,
  "1L": 2422.86,
  "500ml": 2507.10,
  "200ml": 2197.94,
  "100ml": 2306.67,
  "15Kg Tin": 3047.62,
  "5L Can": 923.81,
  "20gm Powder": 2809.52,
  "50gm Powder": 2336.00,
  "100gm Powder": 2309.71,
  "20gm Bar": 2647.05,
  "50gm Bar": 2240.76,
  "100gm Bar": 2242.66
};

const SAMPLE_DISTRIBUTORS = [
  {
    id: "dist_1",
    exeName: "RIBIN",
    place: "KANNUR",
    name: "Aadhis Agency",
    sales: {
      "2L": 2, "1L": 35, "500ml": 30, "200ml": 20, "100ml": 15,
      "15Kg Tin": 50, "5L Can": 20, "20gm Powder": 4, "50gm Powder": 4,
      "100gm Powder": 1, "20gm Bar": 4, "50gm Bar": 4, "100gm Bar": 1
    }
  },
  {
    id: "dist_2",
    exeName: "RIBIN",
    place: "THALASSERY",
    name: "Kalpaka Agencies",
    sales: {
      "2L": 0, "1L": 20, "500ml": 15, "200ml": 5, "100ml": 2,
      "15Kg Tin": 5, "5L Can": 0, "20gm Powder": 0, "50gm Powder": 0,
      "100gm Powder": 0, "20gm Bar": 0, "50gm Bar": 0, "100gm Bar": 0
    }
  },
  {
    id: "dist_3",
    exeName: "RIBIN",
    place: "PAYYANNUR",
    name: "Liya marketing",
    sales: {
      "2L": 0, "1L": 15, "500ml": 10, "200ml": 5, "100ml": 2,
      "15Kg Tin": 5, "5L Can": 5, "20gm Powder": 2, "50gm Powder": 2,
      "100gm Powder": 0, "20gm Bar": 2, "50gm Bar": 2, "100gm Bar": 0
    }
  },
  {
    id: "dist_4",
    exeName: "SOORAJ",
    place: "TALIPARAMBA",
    name: "PP Traders",
    sales: {
      "2L": 1, "1L": 35, "500ml": 35, "200ml": 15, "100ml": 10,
      "15Kg Tin": 10, "5L Can": 10, "20gm Powder": 2, "50gm Powder": 2,
      "100gm Powder": 1, "20gm Bar": 2, "50gm Bar": 2, "100gm Bar": 1
    }
  },
  {
    id: "dist_5",
    exeName: "SOORAJ",
    place: "IRITTY",
    name: "Karunya",
    sales: {
      "2L": 0, "1L": 15, "500ml": 10, "200ml": 5, "100ml": 2,
      "15Kg Tin": 5, "5L Can": 0, "20gm Powder": 1, "50gm Powder": 1,
      "100gm Powder": 0, "20gm Bar": 1, "50gm Bar": 1, "100gm Bar": 0
    }
  },
  {
    id: "dist_6",
    exeName: "Manoj",
    place: "MATTANNUR",
    name: "SS Distributors",
    sales: {
      "2L": 2, "1L": 35, "500ml": 30, "200ml": 20, "100ml": 5,
      "15Kg Tin": 30, "5L Can": 5, "20gm Powder": 4, "50gm Powder": 3,
      "100gm Powder": 3, "20gm Bar": 4, "50gm Bar": 4, "100gm Bar": 2
    }
  },
  {
    id: "dist_7",
    exeName: "Vacant",
    place: "KANNUR",
    name: "Puthuma Agencies",
    sales: {
      "2L": 1, "1L": 35, "500ml": 35, "200ml": 25, "100ml": 5,
      "15Kg Tin": 75, "5L Can": 20, "20gm Powder": 0, "50gm Powder": 0,
      "100gm Powder": 0, "20gm Bar": 0, "50gm Bar": 0, "100gm Bar": 0
    }
  },
  {
    id: "dist_8",
    exeName: "Vacant",
    place: "THALASSERY",
    name: "SJ Traders",
    sales: {
      "2L": 0, "1L": 12, "500ml": 10, "200ml": 5, "100ml": 2,
      "15Kg Tin": 5, "5L Can": 5, "20gm Powder": 1, "50gm Powder": 1,
      "100gm Powder": 0, "20gm Bar": 1, "50gm Bar": 0, "100gm Bar": 1
    }
  },
  {
    id: "dist_9",
    exeName: "Vacant",
    place: "PAYYANNUR",
    name: "Bharathi sales Corporation",
    sales: {
      "2L": 0, "1L": 15, "500ml": 10, "200ml": 5, "100ml": 2,
      "15Kg Tin": 5, "5L Can": 5, "20gm Powder": 0, "50gm Powder": 0,
      "100gm Powder": 0, "20gm Bar": 0, "50gm Bar": 0, "100gm Bar": 0
    }
  },
  {
    id: "dist_10",
    exeName: "Vacant",
    place: "TALIPARAMBA",
    name: "Sagar Enterprises",
    sales: {
      "2L": 0, "1L": 10, "500ml": 10, "200ml": 5, "100ml": 3,
      "15Kg Tin": 5, "5L Can": 5, "20gm Powder": 1, "50gm Powder": 1,
      "100gm Powder": 0, "20gm Bar": 1, "50gm Bar": 1, "100gm Bar": 0
    }
  }
];

const DEFAULT_METADATA = {
  district: "KANNUR ZONE",
  preparedBy: "CHANDRAN- NP",
  approvedBy: "",
  month: "2026-06"
};
