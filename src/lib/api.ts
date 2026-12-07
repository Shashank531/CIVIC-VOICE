export const API_BASE_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:8000"
).replace(/\/+$/, "");

export interface ExtractedEntities {
  location: string | null;
  dates_mentioned: string[];
  numeric_mentions: string[];
}

export interface AnalyzeResponse {
  department: string;
  department_confidence: number;
  urgency_level: string;
  urgency_score: number;
  resolution_prediction: string;
  resolution_days_expected: string;
  policy_summary: string;
  extracted_entities: ExtractedEntities;
  features_used: string;
  complaint_ref?: string | null;
  created_at?: string | null;
  saved?: boolean;
}

export interface CitizenUser {
  id: number;
  user_code: string;
  display_name: string;
  city: string;
  created_at: string;
  last_login_at: string;
  complaint_count: number;
}

export interface AuthResponse {
  user: CitizenUser;
  is_new: boolean;
}

export interface ComplaintFeedback {
  complaint_ref: string;
  is_accurate: boolean;
  rating: number;
  corrected_department: string;
  comment: string;
  updated_at: string;
}

export interface SavedComplaint {
  id: number;
  complaint_ref: string;
  user_code: string;
  complaint_text: string;
  status: string;
  created_at: string;
  feedback?: ComplaintFeedback | null;
  result: AnalyzeResponse;
}

export interface UserComplaintsResponse {
  user: CitizenUser;
  complaints: SavedComplaint[];
  summary: {
    total: number;
    departments_count: number;
    feedback_count?: number;
    by_urgency: {
      Critical: number;
      High: number;
      Medium: number;
      Low: number;
    };
    top_departments?: Array<{
      department: string;
      count: number;
    }>;
  };
}

async function parseErrorMessage(
  response: Response,
  fallback: string,
): Promise<string> {
  try {
    const data = await response.json();
    if (typeof data?.detail === "string" && data.detail.trim()) {
      return data.detail;
    }
  } catch {
    // Ignore non-JSON error responses
  }
  return fallback;
}

export async function analyzeComplaint(
  complaintText: string,
  userCode: string,
): Promise<AnalyzeResponse> {
  const response = await fetch(`${API_BASE_URL}/analyze`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      complaint_text: complaintText,
      user_code: userCode,
    }),
  });
  if (!response.ok) {
    throw new Error(
      await parseErrorMessage(response, "Failed to analyze complaint"),
    );
  }
  return response.json();
}

export async function createCitizenCode(
  name: string,
  city = "",
): Promise<AuthResponse> {
  const response = await fetch(`${API_BASE_URL}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ mode: "new", name, city }),
  });
  if (!response.ok) {
    throw new Error(
      await parseErrorMessage(response, "Could not create citizen code"),
    );
  }
  return response.json();
}

export async function loginWithCitizenCode(
  userCode: string,
): Promise<AuthResponse> {
  const response = await fetch(`${API_BASE_URL}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ mode: "code", user_code: userCode }),
  });
  if (!response.ok) {
    throw new Error(
      await parseErrorMessage(response, "Citizen code not found"),
    );
  }
  return response.json();
}

export async function fetchCitizenProfile(
  userCode: string,
): Promise<CitizenUser> {
  const response = await fetch(
    `${API_BASE_URL}/auth/me/${encodeURIComponent(userCode)}`,
  );
  if (!response.ok) {
    throw new Error(
      await parseErrorMessage(response, "Could not load citizen profile"),
    );
  }
  const data = await response.json();
  return data.user;
}

export async function getUserComplaints(
  userCode: string,
): Promise<UserComplaintsResponse> {
  const response = await fetch(
    `${API_BASE_URL}/complaints/user/${encodeURIComponent(userCode)}`,
  );
  if (!response.ok) {
    throw new Error(
      await parseErrorMessage(response, "Could not load your complaints"),
    );
  }
  return response.json();
}

export async function getComplaintByRef(
  complaintRef: string,
  userCode: string,
): Promise<SavedComplaint> {
  const response = await fetch(
    `${API_BASE_URL}/complaints/detail/${encodeURIComponent(complaintRef)}?user_code=${encodeURIComponent(userCode)}`,
  );
  if (!response.ok) {
    throw new Error(
      await parseErrorMessage(response, "Complaint record not found"),
    );
  }
  return response.json();
}

export async function updateCitizenProfile(
  userCode: string,
  displayName: string,
  city = "",
): Promise<CitizenUser> {
  const response = await fetch(
    `${API_BASE_URL}/auth/profile/${encodeURIComponent(userCode)}`,
    {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ display_name: displayName, city }),
    },
  );
  if (!response.ok) {
    throw new Error(
      await parseErrorMessage(response, "Failed to update profile"),
    );
  }
  const data = await response.json();
  return data.user;
}

export async function submitComplaintFeedback(
  complaintRef: string,
  payload: {
    user_code: string;
    is_accurate: boolean;
    rating: number;
    corrected_department?: string;
    comment?: string;
  },
): Promise<ComplaintFeedback> {
  const response = await fetch(
    `${API_BASE_URL}/complaints/${encodeURIComponent(complaintRef)}/feedback`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    },
  );
  if (!response.ok) {
    throw new Error(
      await parseErrorMessage(response, "Could not save feedback"),
    );
  }
  const data = await response.json();
  return data.feedback;
}

export async function deleteComplaint(
  complaintRef: string,
  userCode: string,
): Promise<void> {
  const response = await fetch(
    `${API_BASE_URL}/complaints/${encodeURIComponent(complaintRef)}?user_code=${encodeURIComponent(userCode)}`,
    { method: "DELETE" },
  );
  if (!response.ok) {
    throw new Error(
      await parseErrorMessage(response, "Could not delete complaint"),
    );
  }
}

export interface HealthResponse {
  status: string;
  message: string;
  departments_supported?: number;
  models?: {
    department: string;
    urgency: string;
    resolution: string;
  };
}

export async function checkBackendHealth(): Promise<HealthResponse> {
  const response = await fetch(`${API_BASE_URL}/health`);
  if (!response.ok) throw new Error("Backend unavailable");
  return response.json();
}

export async function getDepartments(): Promise<string[]> {
  const response = await fetch(`${API_BASE_URL}/departments`);
  if (!response.ok) throw new Error("Failed to fetch departments");
  const data = await response.json();
  return data.departments;
}
