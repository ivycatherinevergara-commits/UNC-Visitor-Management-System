const STORAGE_KEY = "unc-vms-demo-v1";

const today = new Date();
const iso = (offset = 0) => {
  const date = new Date(today);
  date.setDate(date.getDate() + offset);
  return date.toISOString().slice(0, 10);
};

export const sampleData = {
  visitors: [
    { id: "VIS-001", name: "Maria Santos", phone: "0917 555 0182", email: "maria.santos@example.com", idType: "Driver's License", idNumber: "N01-**-4821" },
    { id: "VIS-002", name: "Jerome Villanueva", phone: "0928 441 7390", email: "jerome.v@example.com", idType: "PhilID", idNumber: "****-****-1294" },
    { id: "VIS-003", name: "Ana Reyes", phone: "0919 230 8421", email: "ana.reyes@example.com", idType: "Passport", idNumber: "P****931" },
    { id: "VIS-004", name: "Paolo Mendoza", phone: "0998 220 1147", email: "paolo.m@example.com", idType: "Company ID", idNumber: "CMP-0198" }
  ],
  visits: [
    { ref: "UNC-2025-1048", visitorId: "VIS-001", purpose: "Document submission", destinations: ["Registrar's Office"], person: "Records Officer", date: iso(0), arrival: "09:00", departure: "10:30", status: "inside", verified: true, entryTime: "9:08 AM", exitTime: "", vehicleId: "VEH-001", destinationStatus: "confirmed" },
    { ref: "UNC-2025-1052", visitorId: "VIS-002", purpose: "Parent consultation", destinations: ["Student Affairs Office"], person: "Guidance Coordinator", date: iso(0), arrival: "10:00", departure: "11:30", status: "pending", verified: false, entryTime: "", exitTime: "", vehicleId: "", destinationStatus: "pending" },
    { ref: "UNC-2025-1039", visitorId: "VIS-003", purpose: "Supplier meeting", destinations: ["Finance Office", "Purchasing Office"], person: "Procurement Officer", date: iso(-1), arrival: "13:00", departure: "15:00", status: "completed", verified: true, entryTime: "1:04 PM", exitTime: "2:42 PM", vehicleId: "VEH-002", destinationStatus: "confirmed" },
    { ref: "UNC-2025-1056", visitorId: "VIS-004", purpose: "Campus inquiry", destinations: ["Admissions Office"], person: "Admissions Counselor", date: iso(0), arrival: "14:00", departure: "15:00", status: "scheduled", verified: false, entryTime: "", exitTime: "", vehicleId: "", destinationStatus: "pending" },
    { ref: "UNC-2025-1032", visitorId: "VIS-002", purpose: "Enrollment assistance", destinations: ["Registrar's Office"], person: "Enrollment Staff", date: iso(-3), arrival: "08:30", departure: "10:00", status: "denied", verified: true, entryTime: "", exitTime: "", vehicleId: "", destinationStatus: "pending" }
  ],
  vehicles: [
    { id: "VEH-001", type: "Sedan", plate: "NCR 4821", color: "Silver", model: "Toyota Vios" },
    { id: "VEH-002", type: "Van", plate: "EAB 7319", color: "White", model: "Nissan Urvan" }
  ],
  events: [
    { id: "EVT-001", name: "UNC Open House 2026", date: iso(14), arrival: "08:30", departure: "12:00", venue: "UNC Sports Palace", organizer: "Admissions Office" },
    { id: "EVT-002", name: "Research and Innovation Forum", date: iso(21), arrival: "13:00", departure: "17:00", venue: "University Auditorium", organizer: "Research and Development Office" },
    { id: "EVT-003", name: "Alumni Homecoming", date: iso(35), arrival: "16:00", departure: "21:00", venue: "UNC Covered Court", organizer: "Alumni Relations Office" }
  ],
  offices: [
    { id: "OFF-01", name: "Registrar's Office", location: "AMS Building, Ground Floor", personnel: "Elena M. Ramos" },
    { id: "OFF-02", name: "Student Affairs Office", location: "Student Pavilion, 2nd Floor", personnel: "Ramon L. Cruz" },
    { id: "OFF-03", name: "Admissions Office", location: "J. Hernandez Building", personnel: "Carla B. Lim" },
    { id: "OFF-04", name: "Finance Office", location: "Administration Building", personnel: "Paula N. Dy" },
    { id: "OFF-05", name: "Purchasing Office", location: "Administration Building", personnel: "Joel A. San Jose" }
  ],
  personnel: [
    { id: "SEC-001", name: "Roberto Dela Cruz", post: "Main Gate", role: "Security Officer", status: "On duty" },
    { id: "SEC-002", name: "Leo Martinez", post: "Gate 2", role: "Security Officer", status: "On duty" },
    { id: "SEC-003", name: "Amelia Flores", post: "Security Office", role: "Shift Supervisor", status: "Off duty" }
  ],
  activity: [
    { text: "Entry approved for Maria Santos", detail: "Main Gate · UNC-2025-1048", time: "9:08 AM" },
    { text: "Destination arrival confirmed", detail: "Registrar's Office", time: "9:19 AM" },
    { text: "Visit pre-registration received", detail: "UNC-2025-1056", time: "8:46 AM" }
  ]
};

export function getData() {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (!stored) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(sampleData));
    return structuredClone(sampleData);
  }
  try {
    const parsed = JSON.parse(stored);
    return {
      ...structuredClone(sampleData),
      ...parsed,
      events: parsed.events || structuredClone(sampleData.events)
    };
  }
  catch {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(sampleData));
    return structuredClone(sampleData);
  }
}

export function saveData(data) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

export function resetData() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(sampleData));
  return structuredClone(sampleData);
}

export function makeReference() {
  return `UNC-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
}

export function visitorFor(data, visit) {
  return data.visitors.find((item) => item.id === visit.visitorId);
}

export function vehicleFor(data, visit) {
  return data.vehicles.find((item) => item.id === visit.vehicleId);
}
