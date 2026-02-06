export interface PriceEstimate {
  min: number;
  max: number;
  label: string;
}

const SERVICE_PRICES: Record<string, PriceEstimate> = {
  "minor-service": {
    min: 180,
    max: 280,
    label: "Minor Service",
  },
  "major-service": {
    min: 350,
    max: 550,
    label: "Major/Logbook Service",
  },
  "brake-service": {
    min: 200,
    max: 450,
    label: "Brake Service",
  },
  "transmission-service": {
    min: 250,
    max: 500,
    label: "Transmission Service",
  },
  "cooling-system": {
    min: 150,
    max: 350,
    label: "Cooling System Service",
  },
  "diagnostic": {
    min: 80,
    max: 160,
    label: "Diagnostic Check",
  },
  "pre-purchase": {
    min: 150,
    max: 250,
    label: "Pre-Purchase Inspection",
  },
  "general-repair": {
    min: 100,
    max: 600,
    label: "General Repair",
  },
};

export function getServiceTypes() {
  return Object.entries(SERVICE_PRICES).map(([key, value]) => ({
    value: key,
    label: value.label,
    estimate: `$${value.min} – $${value.max}`,
  }));
}

export function getEstimate(serviceType: string): PriceEstimate | null {
  return SERVICE_PRICES[serviceType] || null;
}
