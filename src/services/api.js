import axios from "axios";

const api = axios.create({
  // baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api",
  baseURL: "https://surepath-server.onrender.com/api",
  headers: {
    "Content-Type": "application/json",
  },
  withCredentials: true,
});

// ======================================================
// CSRF MANAGEMENT
// Staff and member sessions use separate CSRF tokens.
// ======================================================

const csrfTokens = {
  staff: null,
  member: null,
};

const csrfRequests = {
  staff: null,
  member: null,
};

export const initializeCsrf = async (
  forceRefresh = false,
  accountType = "staff",
) => {
  if (!["staff", "member"].includes(accountType)) {
    throw new Error("Invalid account type for CSRF initialization.");
  }

  if (csrfTokens[accountType] && !forceRefresh) {
    return csrfTokens[accountType];
  }

  if (csrfRequests[accountType]) {
    return csrfRequests[accountType];
  }

  const endpoint =
    accountType === "member" ? "/member-auth/csrf" : "/auth/csrf";

  csrfRequests[accountType] = api
    .get(endpoint)
    .then((response) => {
      csrfTokens[accountType] = response.data.csrfToken;
      return csrfTokens[accountType];
    })
    .finally(() => {
      csrfRequests[accountType] = null;
    });

  return csrfRequests[accountType];
};

export const clearCsrfToken = (accountType = null) => {
  if (accountType) {
    csrfTokens[accountType] = null;
    return;
  }

  csrfTokens.staff = null;
  csrfTokens.member = null;
};

// ======================================================
// AUTOMATIC CSRF HEADER
// ======================================================

api.interceptors.request.use(async (config) => {
  const method = (config.method || "get").toLowerCase();
  const safeMethods = ["get", "head", "options"];

  if (!safeMethods.includes(method)) {
    const url = config.url || "";

    const memberRequest = url.startsWith("/member-");
    const accountType = memberRequest ? "member" : "staff";

    const token = await initializeCsrf(false, accountType);

    config.headers = config.headers || {};
    config.headers["X-CSRF-Token"] = token;
  }

  return config;
});

// ======================================================
// STAFF CONSULTATION API
// ======================================================

export const getConsultationCases = async () => {
  const response = await api.get("/consultation-cases");
  return response.data;
};

export const getConsultationCaseById = async (caseId) => {
  const response = await api.get(`/consultation-cases/${caseId}`);
  return response.data;
};

export const getDiscoveryAssessment = async (caseId) => {
  const response = await api.get(`/discovery/${caseId}`);
  return response.data;
};

export const getNextDiscoveryQuestion = async (caseId) => {
  const response = await api.get(`/discovery/${caseId}/next`);
  return response.data;
};

export const submitDiscoveryResponse = async (caseId, payload) => {
  const response = await api.post(`/discovery/${caseId}/respond`, payload);
  return response.data;
};

export const generateCoverageBlueprint = async (caseId) => {
  const response = await api.post(`/coverage-blueprints/${caseId}/generate`);
  return response.data;
};

export const getCoverageBlueprint = async (caseId) => {
  const response = await api.get(`/coverage-blueprints/${caseId}`);
  return response.data;
};

export const updateBlueprintInformationGap = async (
  blueprintId,
  gapId,
  payload,
) => {
  const response = await api.patch(
    `/coverage-blueprint-reviews/${blueprintId}/gaps/${gapId}`,
    payload,
  );
  return response.data;
};

export const reviewCoverageBlueprint = async (blueprintId, payload) => {
  const response = await api.patch(
    `/coverage-blueprint-reviews/${blueprintId}/review`,
    payload,
  );
  return response.data;
};

export const reopenCoverageBlueprint = async (blueprintId) => {
  const response = await api.patch(
    `/coverage-blueprint-reviews/${blueprintId}/reopen`,
  );
  return response.data;
};

export const getDecisionGate = async (caseId) => {
  const response = await api.get(`/decision-gates/${caseId}`);
  return response.data;
};

export const transitionConsultationStage = async (caseId, targetStage) => {
  const response = await api.patch(`/consultation-cases/${caseId}/transition`, {
    targetStage,
  });

  return response.data;
};

// ======================================================
// STAFF VERIFICATION API
// ======================================================

export const initializeVerification = async (caseId) => {
  const response = await api.post(`/verifications/${caseId}/initialize`);
  return response.data;
};

export const getVerificationAssessment = async (caseId) => {
  const response = await api.get(`/verifications/${caseId}`);
  return response.data;
};

export const updateVerificationItem = async (caseId, topic, payload) => {
  const response = await api.patch(
    `/verifications/${caseId}/items/${topic}`,
    payload,
  );

  return response.data;
};

export const completeVerification = async (caseId) => {
  const response = await api.patch(`/verifications/${caseId}/complete`);
  return response.data;
};

// ======================================================
// MEMBER API
// ======================================================

// Consultations

export const getMemberConsultations = async () => {
  const response = await api.get("/member-consultations");
  return response.data;
};

export const getMemberConsultationById = async (caseId) => {
  const response = await api.get(`/member-consultations/${caseId}`);
  return response.data;
};

// Discovery

export const getMemberDiscoveryOverview = async () => {
  const response = await api.get("/member-discovery");
  return response.data;
};

export const getMemberDiscoveryDetails = async (caseId) => {
  const response = await api.get(`/member-discovery/${caseId}`);
  return response.data;
};

// Coverage Blueprint

export const getMemberCoverageBlueprints = async () => {
  const response = await api.get("/member-coverage-blueprints");
  return response.data;
};

export const getMemberCoverageBlueprint = async (caseId) => {
  const response = await api.get(`/member-coverage-blueprints/${caseId}`);
  return response.data;
};

// Verification

export const getMemberVerificationOverview = async () => {
  const response = await api.get("/member-verifications");
  return response.data;
};

export const getMemberVerificationDetails = async (caseId) => {
  const response = await api.get(`/member-verifications/${caseId}`);
  return response.data;
};

// Decision Gate

export const getMemberDecisionGate = async (caseId) => {
  const response = await api.get(`/member-decision-gates/${caseId}`);
  return response.data;
};

// Conversations

export const getMemberConversationMessages = async (caseId) => {
  const response = await api.get(`/member-conversations/${caseId}/messages`);
  return response.data;
};

export const sendMemberConversationMessage = async (caseId, content) => {
  const response = await api.post(`/member-conversations/${caseId}/messages`, {
    content,
  });

  return response.data;
};

export const markMemberConversationAsRead = async (caseId) => {
  const response = await api.patch(`/member-conversations/${caseId}/read`);

  return response.data;
};

// ======================================================
// MEMBER MANAGEMENT API (STAFF)
// ======================================================

export const getMembers = async () => {
  const response = await api.get("/members");
  return response.data;
};

export const createMember = async (payload) => {
  const response = await api.post("/members", payload);
  return response.data;
};

export const getMemberById = async (memberId) => {
  const response = await api.get(`/members/${memberId}`);
  return response.data;
};

export const createConsultationCase = async (payload) => {
  const response = await api.post("/consultation-cases", payload);
  return response.data;
};

export const createMemberInvitation = async (memberId) => {
  const response = await api.post(`/member-invitations/${memberId}`);
  return response.data;
};

// ======================================================
// STAFF MANAGEMENT API
// ======================================================

export const getStaff = async () => {
  const response = await api.get("/staff");
  return response.data;
};

export const createAdvocate = async (payload) => {
  const response = await api.post("/staff", payload);
  return response.data;
};

export const updateAdvocateStatus = async (staffId, status) => {
  const response = await api.patch(`/staff/${staffId}/status`, { status });

  return response.data;
};

export const assignConsultationAdvocate = async (caseId, advocateId) => {
  const response = await api.patch(`/consultation-cases/${caseId}/assign`, {
    advocateId,
  });

  return response.data;
};

export const getMemberConversations = async () => {
  const response = await api.get("/member-conversations");
  return response.data;
};

// ======================================================
// STAFF CONVERSATION API
// ======================================================

export const getStaffConversations = async () => {
  const response = await api.get("/conversations");
  return response.data;
};

export const getStaffConversationMessages = async (caseId) => {
  const response = await api.get(`/conversations/${caseId}/messages`);
  return response.data;
};

export const sendStaffConversationMessage = async (caseId, content) => {
  const response = await api.post(`/conversations/${caseId}/messages`, {
    content,
  });

  return response.data;
};

export const markStaffConversationAsRead = async (caseId) => {
  const response = await api.patch(`/conversations/${caseId}/read`);
  return response.data;
};

export default api;
