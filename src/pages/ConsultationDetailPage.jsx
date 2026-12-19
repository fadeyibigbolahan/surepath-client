import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";

import {
  getConsultationCaseById,
  getDiscoveryAssessment,
  getNextDiscoveryQuestion,
  submitDiscoveryResponse,
  generateCoverageBlueprint,
  getCoverageBlueprint,
  updateBlueprintInformationGap,
  reviewCoverageBlueprint,
  reopenCoverageBlueprint,
  getDecisionGate,
  transitionConsultationStage,
  getVerificationAssessment,
  updateVerificationItem,
  completeVerification,
  getStaff,
  assignConsultationAdvocate,
} from "../services/api";

import StaffConversationPanel from "../components/StaffConversationPanel";

import { useAuth } from "../context/AuthContext";

// ======================================================
// HELPERS
// ======================================================

function formatLabel(value) {
  if (!value) return "Not set";
  return String(value).replaceAll("_", " ");
}

function getMemberName(member) {
  if (!member) return "Member";

  const name = `${member.firstName || ""} ${member.lastName || ""}`.trim();

  return name || member.email || "Member";
}

function getAdvocateName(advocate) {
  if (!advocate) return "Not assigned";

  const name = `${advocate.firstName || ""} ${advocate.lastName || ""}`.trim();

  return name || advocate.name || advocate.email || "Assigned advocate";
}

function getErrorMessage(error, fallback) {
  return error.response?.data?.message || error.message || fallback;
}

function unwrap(result) {
  return result?.data ?? result;
}

function unwrapConsultation(result) {
  const payload = unwrap(result);

  return (
    payload?.consultation ||
    payload?.data?.consultation ||
    payload?.data ||
    payload
  );
}

// ======================================================
// MAIN PAGE
// ======================================================

export default function ConsultationDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();

  const isAdmin = user?.role === "admin";

  const [selectedCase, setSelectedCase] = useState(null);
  const [detailsLoading, setDetailsLoading] = useState(true);
  const [detailsError, setDetailsError] = useState("");

  // Advocate assignment
  const [advocates, setAdvocates] = useState([]);
  const [selectedAdvocateId, setSelectedAdvocateId] = useState("");
  const [advocatesLoading, setAdvocatesLoading] = useState(false);
  const [assignmentLoading, setAssignmentLoading] = useState(false);
  const [assignmentError, setAssignmentError] = useState("");
  const [assignmentMessage, setAssignmentMessage] = useState("");

  // Guided discovery
  const [discovery, setDiscovery] = useState(null);
  const [nextQuestion, setNextQuestion] = useState(null);
  const [discoveryLoading, setDiscoveryLoading] = useState(false);
  const [discoveryError, setDiscoveryError] = useState("");
  const [response, setResponse] = useState("");
  const [requiresFollowUp, setRequiresFollowUp] = useState(false);
  const [followUpReason, setFollowUpReason] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitMessage, setSubmitMessage] = useState("");

  // Coverage blueprint
  const [blueprint, setBlueprint] = useState(null);
  const [blueprintLoading, setBlueprintLoading] = useState(false);
  const [blueprintError, setBlueprintError] = useState("");
  const [blueprintMessage, setBlueprintMessage] = useState("");
  const [blueprintActionLoading, setBlueprintActionLoading] = useState(false);
  const [gapForms, setGapForms] = useState({});
  const [reviewDecision, setReviewDecision] = useState("approved");

  // Decision gate
  const [decisionGate, setDecisionGate] = useState(null);
  const [decisionGateLoading, setDecisionGateLoading] = useState(false);
  const [decisionGateError, setDecisionGateError] = useState("");

  // Workflow transition
  const [transitionLoading, setTransitionLoading] = useState(false);
  const [transitionError, setTransitionError] = useState("");
  const [transitionMessage, setTransitionMessage] = useState("");

  // Verification
  const [verification, setVerification] = useState(null);
  const [verificationLoading, setVerificationLoading] = useState(false);
  const [verificationError, setVerificationError] = useState("");
  const [verificationMessage, setVerificationMessage] = useState("");
  const [verificationForms, setVerificationForms] = useState({});
  const [verificationSaving, setVerificationSaving] = useState({});

  // Completion
  const [completionLoading, setCompletionLoading] = useState(false);
  const [completionError, setCompletionError] = useState("");
  const [completionMessage, setCompletionMessage] = useState("");

  // Derived case state
  const isCompleted =
    selectedCase?.stage === "completed" || selectedCase?.status === "completed";

  const isInVerification =
    selectedCase?.stage === "verification" ||
    selectedCase?.stage === "completed";

  // ====================================================
  // LOAD ACTIVE ADVOCATES
  // ====================================================

  const loadAdvocates = useCallback(async () => {
    try {
      setAdvocatesLoading(true);
      setAssignmentError("");

      const result = await getStaff();
      const payload = unwrap(result);

      const staffList = Array.isArray(payload)
        ? payload
        : Array.isArray(payload?.staff)
          ? payload.staff
          : Array.isArray(payload?.users)
            ? payload.users
            : Array.isArray(payload?.data)
              ? payload.data
              : [];

      const activeAdvocates = staffList.filter(
        (staff) =>
          staff.role === "advocate" &&
          (staff.status === "active" || staff.isActive === true),
      );

      setAdvocates(activeAdvocates);
    } catch (err) {
      setAssignmentError(
        getErrorMessage(err, "Unable to load available advocates."),
      );
    } finally {
      setAdvocatesLoading(false);
    }
  }, []);

  // ====================================================
  // ASSIGN / REASSIGN ADVOCATE
  // ====================================================

  const handleAssignAdvocate = async () => {
    if (!selectedCase || !selectedAdvocateId) {
      setAssignmentError("Please select an advocate.");
      return;
    }

    try {
      setAssignmentLoading(true);
      setAssignmentError("");
      setAssignmentMessage("");

      const result = await assignConsultationAdvocate(
        selectedCase._id,
        selectedAdvocateId,
      );

      const updatedCase = unwrapConsultation(result);

      if (!updatedCase?._id) {
        throw new Error(
          "The advocate assignment was submitted, but the updated consultation could not be read. Refresh the consultation to confirm the assignment.",
        );
      }

      setSelectedCase(updatedCase);
      setSelectedAdvocateId("");

      setAssignmentMessage(
        result?.message || "Advocate assigned successfully.",
      );
    } catch (err) {
      setAssignmentError(
        getErrorMessage(err, "Unable to assign this advocate."),
      );
    } finally {
      setAssignmentLoading(false);
    }
  };

  // ====================================================
  // REMOVE ADVOCATE ASSIGNMENT
  // ====================================================

  const handleUnassignAdvocate = async () => {
    if (!selectedCase?.advocate) return;

    const confirmed = window.confirm(
      "Remove the currently assigned advocate from this consultation?",
    );

    if (!confirmed) return;

    try {
      setAssignmentLoading(true);
      setAssignmentError("");
      setAssignmentMessage("");

      const result = await assignConsultationAdvocate(selectedCase._id, null);

      const updatedCase = unwrapConsultation(result);

      if (!updatedCase?._id) {
        throw new Error(
          "The assignment removal was submitted, but the updated consultation could not be read. Refresh the consultation to confirm the change.",
        );
      }

      setSelectedCase(updatedCase);
      setSelectedAdvocateId("");

      setAssignmentMessage("Advocate assignment removed successfully.");
    } catch (err) {
      setAssignmentError(
        getErrorMessage(err, "Unable to remove the advocate assignment."),
      );
    } finally {
      setAssignmentLoading(false);
    }
  };

  // ====================================================
  // INITIALIZE BLUEPRINT GAP FORMS
  // ====================================================

  const initializeGapForms = useCallback((data) => {
    const forms = {};

    (data?.informationGaps || []).forEach((gap) => {
      forms[gap._id] = {
        status: gap.status || "missing",
        verificationEvidence: gap.verificationEvidence || "",
        verificationSource: gap.verificationSource || "",
      };
    });

    setGapForms(forms);
  }, []);

  // ====================================================
  // LOAD DISCOVERY
  // ====================================================

  const loadDiscovery = useCallback(async (caseId) => {
    try {
      setDiscoveryLoading(true);
      setDiscoveryError("");
      setSubmitMessage("");

      const [assessmentResult, questionResult] = await Promise.all([
        getDiscoveryAssessment(caseId),
        getNextDiscoveryQuestion(caseId),
      ]);

      setDiscovery(unwrap(assessmentResult));
      setNextQuestion(unwrap(questionResult));
    } catch (err) {
      setDiscoveryError(
        getErrorMessage(
          err,
          "Unable to load Guided Discovery. Please check the backend.",
        ),
      );
    } finally {
      setDiscoveryLoading(false);
    }
  }, []);

  // ====================================================
  // LOAD COVERAGE BLUEPRINT
  // ====================================================

  const loadBlueprintWorkspace = useCallback(
    async (caseId) => {
      try {
        setBlueprintLoading(true);
        setBlueprintError("");
        setBlueprintMessage("");

        const result = await getCoverageBlueprint(caseId);
        const data = unwrap(result);

        setBlueprint(data);
        initializeGapForms(data);
      } catch (err) {
        if (err.response?.status === 404) {
          setBlueprint(null);
          setGapForms({});
          setBlueprintError("");
        } else {
          setBlueprintError(
            getErrorMessage(err, "Unable to load the Coverage Blueprint."),
          );
        }
      } finally {
        setBlueprintLoading(false);
      }
    },
    [initializeGapForms],
  );

  // ====================================================
  // LOAD DECISION GATE
  // ====================================================

  const loadDecisionGate = useCallback(async (caseId) => {
    try {
      setDecisionGateLoading(true);
      setDecisionGateError("");

      const result = await getDecisionGate(caseId);

      setDecisionGate(unwrap(result));
    } catch (err) {
      setDecisionGateError(
        getErrorMessage(err, "Unable to load Decision Gate readiness."),
      );
    } finally {
      setDecisionGateLoading(false);
    }
  }, []);

  // ====================================================
  // LOAD VERIFICATION
  // ====================================================

  const loadVerification = useCallback(async (caseId) => {
    try {
      setVerificationLoading(true);
      setVerificationError("");

      const result = await getVerificationAssessment(caseId);
      const data = unwrap(result);

      setVerification(data);

      const forms = {};

      (data?.items || []).forEach((item) => {
        forms[item.topic] = {
          status: item.status || "pending",
          evidence: item.evidence || "",
          source: item.source || "",
          notes: item.notes || "",
          followUpReason: item.followUpReason || "",
        };
      });

      setVerificationForms(forms);
    } catch (err) {
      setVerificationError(
        getErrorMessage(err, "Unable to load Verification assessment."),
      );
    } finally {
      setVerificationLoading(false);
    }
  }, []);

  // ====================================================
  // OPEN CONSULTATION
  // ====================================================

  const openCase = useCallback(
    async (caseId) => {
      try {
        setDetailsLoading(true);
        setDetailsError("");
        setSelectedCase(null);

        // Reset advocate assignment state
        setAdvocates([]);
        setSelectedAdvocateId("");
        setAssignmentError("");
        setAssignmentMessage("");

        // Reset Discovery
        setDiscovery(null);
        setNextQuestion(null);
        setResponse("");
        setRequiresFollowUp(false);
        setFollowUpReason("");
        setSubmitMessage("");
        setDiscoveryError("");

        // Reset Blueprint
        setBlueprint(null);
        setBlueprintError("");
        setBlueprintMessage("");
        setGapForms({});

        // Reset Decision Gate
        setDecisionGate(null);
        setDecisionGateError("");

        // Reset transition
        setTransitionError("");
        setTransitionMessage("");

        // Reset Verification
        setVerification(null);
        setVerificationError("");
        setVerificationMessage("");
        setVerificationForms({});
        setVerificationSaving({});

        // Reset completion
        setCompletionError("");
        setCompletionMessage("");

        const result = await getConsultationCaseById(caseId);
        const consultation = unwrap(result);

        setSelectedCase(consultation);

        const workspaceRequests = [
          loadDiscovery(caseId),
          loadBlueprintWorkspace(caseId),
          loadDecisionGate(caseId),
          loadAdvocates(),
        ];

        if (
          consultation.stage === "verification" ||
          consultation.stage === "completed" ||
          consultation.status === "completed"
        ) {
          workspaceRequests.push(loadVerification(caseId));
        }

        await Promise.all(workspaceRequests);
      } catch (err) {
        setDetailsError(
          getErrorMessage(err, "Unable to load this consultation's details."),
        );
      } finally {
        setDetailsLoading(false);
      }
    },
    [
      loadAdvocates,
      loadBlueprintWorkspace,
      loadDecisionGate,
      loadDiscovery,
      loadVerification,
    ],
  );

  // ====================================================
  // REFRESH WORKSPACE
  // ====================================================

  const refreshWorkspace = async () => {
    if (!selectedCase) return;

    const caseId = selectedCase._id;

    try {
      const result = await getConsultationCaseById(caseId);
      const latestCase = unwrap(result);

      setSelectedCase(latestCase);

      const workspaceRequests = [
        loadDiscovery(caseId),
        loadBlueprintWorkspace(caseId),
        loadDecisionGate(caseId),
      ];

      if (
        latestCase.stage === "verification" ||
        latestCase.stage === "completed" ||
        latestCase.status === "completed"
      ) {
        workspaceRequests.push(loadVerification(caseId));
      } else {
        setVerification(null);
        setVerificationForms({});
      }

      await Promise.all(workspaceRequests);
    } catch (err) {
      setDetailsError(
        getErrorMessage(err, "The workspace could not be fully refreshed."),
      );
    }
  };

  // ====================================================
  // INITIAL PAGE LOAD
  // ====================================================

  useEffect(() => {
    if (id) {
      openCase(id);
    } else {
      setDetailsLoading(false);
      setDetailsError("No consultation ID was provided in the URL.");
    }
  }, [id, openCase]);

  // ====================================================
  // DISCOVERY SUBMISSION
  // ====================================================

  const handleSubmitResponse = async (event) => {
    event.preventDefault();

    if (!selectedCase || !nextQuestion || !response.trim() || isCompleted) {
      return;
    }

    if (requiresFollowUp && !followUpReason.trim()) {
      return;
    }

    try {
      setSubmitting(true);
      setDiscoveryError("");
      setSubmitMessage("");

      const topic =
        nextQuestion.topic ||
        nextQuestion.nextAction?.topic ||
        nextQuestion.question?.topic ||
        discovery?.nextAction?.topic;

      if (!topic) {
        throw new Error(
          "The backend did not provide a discovery topic. Please refresh Discovery.",
        );
      }

      const result = await submitDiscoveryResponse(selectedCase._id, {
        topic,
        content: response.trim(),
        requiresFollowUp,
        followUpReason: requiresFollowUp ? followUpReason.trim() : "",
      });

      const payload = unwrap(result);

      setSubmitMessage(
        payload.complete
          ? "Required discovery topics have been captured. Review the assessment before proceeding."
          : "Response saved successfully.",
      );

      setResponse("");
      setRequiresFollowUp(false);
      setFollowUpReason("");

      await refreshWorkspace();
    } catch (err) {
      setDiscoveryError(
        getErrorMessage(err, "Unable to save this discovery response."),
      );
    } finally {
      setSubmitting(false);
    }
  };

  // ====================================================
  // GENERATE COVERAGE BLUEPRINT
  // ====================================================

  const handleGenerateBlueprint = async () => {
    if (!selectedCase || isCompleted) return;

    try {
      setBlueprintActionLoading(true);
      setBlueprintError("");
      setBlueprintMessage("");

      const result = await generateCoverageBlueprint(selectedCase._id);
      const data = unwrap(result);

      setBlueprint(data);
      initializeGapForms(data);

      setBlueprintMessage(
        result.message || "Coverage Blueprint generated successfully.",
      );

      await loadDecisionGate(selectedCase._id);
    } catch (err) {
      setBlueprintError(
        getErrorMessage(err, "Unable to generate the Coverage Blueprint."),
      );
    } finally {
      setBlueprintActionLoading(false);
    }
  };

  // ====================================================
  // UPDATE BLUEPRINT GAP FORM
  // ====================================================

  const updateGapForm = (gapId, field, value) => {
    if (isCompleted) return;

    setGapForms((previous) => ({
      ...previous,
      [gapId]: {
        ...(previous[gapId] || {}),
        [field]: value,
      },
    }));
  };

  // ====================================================
  // SAVE BLUEPRINT GAP
  // ====================================================

  const handleSaveGap = async (gap) => {
    if (!blueprint || isCompleted) return;

    const form = gapForms[gap._id] || {};

    const status = form.status || "missing";
    const evidence = (form.verificationEvidence || "").trim();
    const source = (form.verificationSource || "").trim();

    if (status === "resolved" && (!evidence || !source)) {
      setBlueprintError(
        "To resolve an information gap, provide both verification evidence and its source.",
      );
      return;
    }

    try {
      setBlueprintActionLoading(true);
      setBlueprintError("");
      setBlueprintMessage("");

      const result = await updateBlueprintInformationGap(
        blueprint._id,
        gap._id,
        {
          status,
          verificationEvidence: evidence,
          verificationSource: source,
        },
      );

      const updatedBlueprint = unwrap(result);

      setBlueprint(updatedBlueprint);
      initializeGapForms(updatedBlueprint);

      setBlueprintMessage("Information gap updated successfully.");

      await loadDecisionGate(selectedCase._id);
    } catch (err) {
      setBlueprintError(
        getErrorMessage(err, "Unable to update this information gap."),
      );
    } finally {
      setBlueprintActionLoading(false);
    }
  };

  // ====================================================
  // REVIEW BLUEPRINT
  // ====================================================

  const handleReviewBlueprint = async (event) => {
    event.preventDefault();

    if (!blueprint || isCompleted) return;

    try {
      setBlueprintActionLoading(true);
      setBlueprintError("");
      setBlueprintMessage("");

      const result = await reviewCoverageBlueprint(blueprint._id, {
        decision: reviewDecision,
      });

      const updatedBlueprint = unwrap(result);

      setBlueprint(updatedBlueprint);
      initializeGapForms(updatedBlueprint);

      setBlueprintMessage(
        reviewDecision === "approved"
          ? "Coverage Blueprint approved."
          : "Changes requested for the Coverage Blueprint.",
      );

      await loadDecisionGate(selectedCase._id);
    } catch (err) {
      setBlueprintError(
        getErrorMessage(err, "Unable to complete the Blueprint review."),
      );
    } finally {
      setBlueprintActionLoading(false);
    }
  };

  // ====================================================
  // REOPEN BLUEPRINT
  // ====================================================

  const handleReopenBlueprint = async () => {
    if (!blueprint || isCompleted) return;

    const confirmed = window.confirm(
      "Reopen this approved Blueprint for changes? It will no longer be approved.",
    );

    if (!confirmed) return;

    try {
      setBlueprintActionLoading(true);
      setBlueprintError("");
      setBlueprintMessage("");

      const result = await reopenCoverageBlueprint(blueprint._id);
      const updatedBlueprint = unwrap(result);

      setBlueprint(updatedBlueprint);
      initializeGapForms(updatedBlueprint);

      setReviewDecision("changes_required");

      setBlueprintMessage("Coverage Blueprint reopened for review.");

      await loadDecisionGate(selectedCase._id);
    } catch (err) {
      setBlueprintError(
        getErrorMessage(err, "Unable to reopen the Coverage Blueprint."),
      );
    } finally {
      setBlueprintActionLoading(false);
    }
  };

  // ====================================================
  // CONTROLLED DISCOVERY -> VERIFICATION TRANSITION
  // ====================================================

  const handleMoveToVerification = async () => {
    if (!selectedCase || !decisionGate || isCompleted) return;

    if (
      selectedCase.stage !== "discovery" ||
      decisionGate.readiness !== "ready"
    ) {
      setTransitionError(
        "This consultation is not currently eligible to enter Verification.",
      );
      return;
    }

    const confirmed = window.confirm(
      "Move this consultation into Verification? The Decision Gate will be checked again by the backend.",
    );

    if (!confirmed) return;

    try {
      setTransitionLoading(true);
      setTransitionError("");
      setTransitionMessage("");

      await transitionConsultationStage(selectedCase._id, "verification");

      setTransitionMessage(
        "Consultation successfully moved into Verification.",
      );

      await refreshWorkspace();
    } catch (err) {
      setTransitionError(
        getErrorMessage(
          err,
          "Unable to move this consultation into Verification.",
        ),
      );

      await loadDecisionGate(selectedCase._id);
    } finally {
      setTransitionLoading(false);
    }
  };

  // ====================================================
  // UPDATE VERIFICATION FORM
  // ====================================================

  const updateVerificationForm = (topic, field, value) => {
    if (isCompleted) return;

    setVerificationForms((previous) => ({
      ...previous,
      [topic]: {
        ...(previous[topic] || {}),
        [field]: value,
      },
    }));
  };

  // ====================================================
  // SAVE VERIFICATION ITEM
  // ====================================================

  const handleSaveVerification = async (item) => {
    if (!selectedCase || isCompleted) return;

    const form = verificationForms[item.topic] || {};

    const status = form.status || "pending";
    const evidence = (form.evidence || "").trim();
    const source = (form.source || "").trim();
    const followUpReason = (form.followUpReason || "").trim();

    if (status === "verified") {
      if (item.evidenceRequired && !evidence) {
        setVerificationError(
          "Evidence is required before marking this item as verified.",
        );
        return;
      }

      if (!item.acceptedSources?.includes(source)) {
        setVerificationError("Select an accepted verification source.");
        return;
      }
    }

    if (status === "requires_follow_up" && !followUpReason) {
      setVerificationError("Provide a reason for the required follow-up.");
      return;
    }

    try {
      setVerificationSaving((previous) => ({
        ...previous,
        [item.topic]: true,
      }));

      setVerificationError("");
      setVerificationMessage("");

      await updateVerificationItem(selectedCase._id, item.topic, {
        status,
        evidence,
        source,
        notes: (form.notes || "").trim(),
        followUpReason,
      });

      await loadVerification(selectedCase._id);

      setVerificationMessage(`${item.label} updated successfully.`);
    } catch (err) {
      setVerificationError(
        getErrorMessage(err, "Unable to save verification."),
      );
    } finally {
      setVerificationSaving((previous) => ({
        ...previous,
        [item.topic]: false,
      }));
    }
  };

  // ====================================================
  // COMPLETE VERIFICATION
  // ====================================================

  const handleCompleteVerification = async () => {
    if (
      !selectedCase ||
      selectedCase.stage !== "verification" ||
      !verification?.summary?.complete ||
      isCompleted
    ) {
      return;
    }

    const confirmed = window.confirm(
      "All required Verification checks have passed. Complete this consultation and close the case? This action cannot be reversed from this workspace.",
    );

    if (!confirmed) return;

    try {
      setCompletionLoading(true);
      setCompletionError("");
      setCompletionMessage("");

      const result = await completeVerification(selectedCase._id);
      const payload = unwrap(result);

      setCompletionMessage(
        payload.message ||
          "Verification completed and consultation closed successfully.",
      );

      await refreshWorkspace();
    } catch (err) {
      setCompletionError(
        getErrorMessage(err, "Unable to complete Verification."),
      );

      await loadVerification(selectedCase._id);
    } finally {
      setCompletionLoading(false);
    }
  };

  // ====================================================
  // DERIVED DISCOVERY VALUES
  // ====================================================

  const currentAction = discovery?.nextAction;

  const currentTopic = discovery?.topics?.find(
    (item) => item.topic === currentAction?.topic,
  );

  const questionText =
    currentTopic?.question ||
    currentAction?.question ||
    nextQuestion?.question ||
    "";

  const activeTopic =
    currentTopic ||
    (nextQuestion?.topic
      ? discovery?.topics?.find((item) => item.topic === nextQuestion.topic)
      : null);

  const discoveryComplete =
    Boolean(discovery?.summary?.requiredTopicsComplete) ||
    currentAction?.type === "review";

  // ====================================================
  // DERIVED BLUEPRINT VALUES
  // ====================================================

  const unresolvedGaps =
    blueprint?.informationGaps?.filter((gap) => gap.status !== "resolved") ||
    [];

  const isBlueprintApproved = blueprint?.reviewStatus === "approved";

  // ====================================================
  // DERIVED DECISION GATE VALUES
  // ====================================================

  const canMoveToVerification =
    selectedCase?.stage === "discovery" &&
    selectedCase?.status !== "on_hold" &&
    !isCompleted &&
    decisionGate?.readiness === "ready" &&
    !transitionLoading &&
    !decisionGateLoading;

  // ======================================================
  // LOADING SCREEN
  // ======================================================

  if (detailsLoading) {
    return (
      <Shell>
        <Card>
          <div className="space-y-4 px-6 py-6" aria-busy="true">
            <div className="h-5 w-64 animate-pulse rounded bg-[#EEF1EF] motion-reduce:animate-none" />
            <div className="h-3.5 w-40 animate-pulse rounded bg-[#F3F6F4] motion-reduce:animate-none" />
            <div className="h-3.5 w-full max-w-md animate-pulse rounded bg-[#F3F6F4] motion-reduce:animate-none" />
            <span className="sr-only">Loading consultation workspace</span>
          </div>
        </Card>
      </Shell>
    );
  }

  // ======================================================
  // ERROR SCREEN
  // ======================================================

  if (detailsError || !selectedCase) {
    return (
      <Shell>
        <Card>
          <div className="space-y-4 px-6 py-6">
            <Notice
              tone="error"
              message={
                detailsError || "The requested consultation was not found."
              }
            />
            <Link
              to="/consultations"
              className={`${BTN_SECONDARY} inline-flex`}
            >
              Back to consultations
            </Link>
          </div>
        </Card>
      </Shell>
    );
  }

  // ======================================================
  // RENDER
  // ======================================================

  return (
    <Shell>
      {/* ================================================
        CONSULTATION OVERVIEW
    ================================================ */}

      <Card>
        <div className="flex flex-col gap-4 border-b border-[#D9DFDB] px-6 py-5 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <h2
              className="text-[1.5rem] leading-tight tracking-tight text-[#14201E]"
              style={SERIF}
            >
              {selectedCase.title || "Member Consultation"}
            </h2>

            <p className="mt-1 text-[14px] text-[#14201E]">
              {getMemberName(selectedCase.member)}
            </p>

            <p className="mt-0.5 break-all text-[13px] text-[#5E6B68]">
              Case ID {selectedCase._id}
            </p>
          </div>

          <Link to="/consultations" className={BTN_SECONDARY}>
            Back to consultations
          </Link>
        </div>

        <MetricStrip
          aria-label="Consultation details"
          items={[
            { label: "Stage", value: formatLabel(selectedCase.stage) },
            { label: "Status", value: formatLabel(selectedCase.status) },
            { label: "SOA status", value: formatLabel(selectedCase.soaStatus) },
          ]}
          flush
        />

        <div className="space-y-5 px-6 py-6">
          {isCompleted && (
            <Notice
              tone="success"
              title="Consultation completed"
              message="This consultation has passed its configured Verification requirements and has been closed. Its records are available below in read-only mode."
            />
          )}

          {/* ADVOCATE ASSIGNMENT */}
          <div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[14px] text-[#5E6B68]">Assigned advocate</p>

                <p className="mt-0.5 text-[15px] font-medium text-[#14201E]">
                  {getAdvocateName(selectedCase.advocate)}
                </p>

                {selectedCase.advocate?.email && (
                  <p className="mt-0.5 text-[13px] text-[#5E6B68]">
                    {selectedCase.advocate.email}
                  </p>
                )}
              </div>

              {selectedCase.advocate && <StatusPill status="assigned" />}
            </div>

            {isAdmin && !isCompleted && (
              <div className="mt-4 space-y-4">
                <Field
                  label={
                    selectedCase.advocate
                      ? "Reassign advocate"
                      : "Select an advocate"
                  }
                  htmlFor="consultation-advocate"
                >
                  <select
                    id="consultation-advocate"
                    value={selectedAdvocateId}
                    onChange={(event) =>
                      setSelectedAdvocateId(event.target.value)
                    }
                    disabled={advocatesLoading || assignmentLoading}
                    className={FIELD}
                  >
                    <option value="">
                      {advocatesLoading
                        ? "Loading advocates..."
                        : "Choose an advocate"}
                    </option>

                    {advocates.map((advocate) => (
                      <option key={advocate._id} value={advocate._id}>
                        {getAdvocateName(advocate)}
                        {advocate.email ? ` — ${advocate.email}` : ""}
                      </option>
                    ))}
                  </select>
                </Field>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={handleAssignAdvocate}
                    disabled={!selectedAdvocateId || assignmentLoading}
                    className={BTN_PRIMARY}
                  >
                    {assignmentLoading
                      ? "Saving..."
                      : selectedCase.advocate
                        ? "Reassign advocate"
                        : "Assign advocate"}
                  </button>

                  {selectedCase.advocate && (
                    <button
                      type="button"
                      onClick={handleUnassignAdvocate}
                      disabled={assignmentLoading}
                      className={BTN_DANGER}
                    >
                      Remove assignment
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={loadAdvocates}
                    disabled={advocatesLoading || assignmentLoading}
                    className={BTN_SECONDARY}
                  >
                    {advocatesLoading ? "Refreshing..." : "Refresh advocates"}
                  </button>
                </div>

                {advocates.length === 0 && !advocatesLoading && (
                  <Notice
                    tone="warning"
                    message="No active advocates are available for assignment. Check Staff Management."
                  />
                )}

                {assignmentError && (
                  <Notice tone="error" message={assignmentError} />
                )}

                {assignmentMessage && (
                  <Notice tone="success" message={assignmentMessage} />
                )}
              </div>
            )}

            {isAdmin && isCompleted && (
              <p className="mt-3 text-[13px] text-[#5E6B68]">
                Advocate assignment is read-only because this consultation is
                completed.
              </p>
            )}
          </div>

          {/* NOTES */}
          <div className="border-t border-[#E8EDEA] pt-5">
            <h3 className="text-[15px] font-semibold text-[#14201E]">
              Consultation notes
            </h3>

            <p className="mt-2 whitespace-pre-wrap text-[14px] leading-6 text-[#5E6B68]">
              {selectedCase.consultationNotes?.trim() ||
                "No consultation notes have been recorded."}
            </p>
          </div>
        </div>
      </Card>

      {/* MEMBER CONVERSATION */}
      <StaffConversationPanel
        caseId={selectedCase?._id || id}
        advocateAssigned={Boolean(selectedCase?.advocate)}
      />

      {/* ================================================
        GUIDED DISCOVERY
    ================================================ */}

      <Card>
        <CardHeader
          phase="Phase 1 · Guided Discovery"
          title="Understand the member’s needs"
          description="Capture the five required topics before generating a Coverage Blueprint."
          action={
            <button
              type="button"
              onClick={() => loadDiscovery(selectedCase._id)}
              disabled={discoveryLoading}
              className={BTN_SECONDARY}
            >
              Refresh assessment
            </button>
          }
        />

        {discoveryLoading && (
          <LoadingRows label="Loading discovery assessment" />
        )}

        {discoveryError && (
          <div className="px-6 pt-5">
            <Notice tone="error" message={discoveryError} />
          </div>
        )}

        {!discoveryLoading && discovery && (
          <>
            <MetricStrip
              aria-label="Discovery summary"
              items={[
                { label: "Captured", value: discovery.summary?.captured ?? 0 },
                { label: "Missing", value: discovery.summary?.missing ?? 0 },
                {
                  label: "Needs clarification",
                  value: discovery.summary?.needsClarification ?? 0,
                },
                {
                  label: "Required topics",
                  value: `${discovery.summary?.captured ?? 0}/${
                    discovery.summary?.totalTopics ?? 5
                  }`,
                },
              ]}
            />

            <div className="divide-y divide-[#E8EDEA] border-b border-[#E8EDEA]">
              {discovery.topics?.map((topic) => (
                <div key={topic.topic} className="px-6 py-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-[15px] font-medium text-[#14201E]">
                        {topic.label}
                      </p>

                      <p className="mt-0.5 text-[14px] text-[#5E6B68]">
                        {topic.question}
                      </p>
                    </div>

                    <StatusPill status={topic.status} />
                  </div>

                  {topic.latestResponse && (
                    <p className="mt-3 whitespace-pre-wrap text-[14px] leading-6 text-[#14201E]">
                      {topic.latestResponse}
                    </p>
                  )}

                  {topic.status === "needs_clarification" &&
                    topic.followUpReason && (
                      <p className="mt-2 text-[14px] text-[#7A5A12]">
                        Clarification needed: {topic.followUpReason}
                      </p>
                    )}
                </div>
              ))}
            </div>

            <div className="space-y-5 px-6 py-6">
              {/* NEXT ACTION */}
              <div className="rounded-xl border border-[#E8EDEA] bg-[#F7F9F8] p-5">
                <p className="text-[13px] font-medium text-[#5E6B68]">
                  Next discovery action
                </p>

                {discoveryComplete ? (
                  <div className="mt-2">
                    <h3
                      className="text-[1.125rem] leading-tight text-[#14201E]"
                      style={SERIF}
                    >
                      Discovery responses captured
                    </h3>

                    <p className="mt-2 text-[14px] leading-6 text-[#5E6B68]">
                      {currentAction?.message ||
                        "Review the assessment before proceeding."}
                    </p>

                    <p className="mt-3 text-[14px] font-medium text-[#14201E]">
                      Next: review the information, then generate the Coverage
                      Blueprint below.
                    </p>
                  </div>
                ) : (
                  <>
                    <h3
                      className="mt-2 text-[1.125rem] leading-tight text-[#14201E]"
                      style={SERIF}
                    >
                      {activeTopic?.label ||
                        currentAction?.label ||
                        "Continue discovery"}
                    </h3>

                    <p className="mt-2 text-[14px] leading-6 text-[#14201E]">
                      {questionText ||
                        "The next question could not be determined. Refresh the assessment."}
                    </p>

                    {currentAction?.reason && (
                      <p className="mt-2 text-[14px] text-[#5E6B68]">
                        Why this matters: {currentAction.reason}
                      </p>
                    )}

                    {!isCompleted && (
                      <form
                        onSubmit={handleSubmitResponse}
                        className="mt-5 space-y-4"
                      >
                        <Field
                          label="Member response"
                          htmlFor="discovery-response"
                        >
                          <textarea
                            id="discovery-response"
                            value={response}
                            onChange={(event) =>
                              setResponse(event.target.value)
                            }
                            rows={4}
                            required
                            placeholder="Record the member’s response in their own words..."
                            className={FIELD}
                          />
                        </Field>

                        <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-[#D9DFDB] bg-white p-4">
                          <input
                            type="checkbox"
                            checked={requiresFollowUp}
                            onChange={(event) => {
                              setRequiresFollowUp(event.target.checked);

                              if (!event.target.checked) {
                                setFollowUpReason("");
                              }
                            }}
                            className="mt-0.5 h-4 w-4 rounded border-[#B5C0BC] accent-[#0F2F2C] focus:outline-none focus-visible:ring-4 focus-visible:ring-[#F2B84B]/50"
                          />

                          <span>
                            <span className="block text-[14px] font-medium text-[#14201E]">
                              This response needs clarification
                            </span>

                            <span className="mt-0.5 block text-[14px] text-[#5E6B68]">
                              Keep this topic open for follow-up.
                            </span>
                          </span>
                        </label>

                        {requiresFollowUp && (
                          <Field
                            label="Clarification reason"
                            htmlFor="follow-up-reason"
                          >
                            <textarea
                              id="follow-up-reason"
                              value={followUpReason}
                              onChange={(event) =>
                                setFollowUpReason(event.target.value)
                              }
                              rows={2}
                              required
                              placeholder="Explain what needs to be clarified..."
                              className={FIELD}
                            />
                          </Field>
                        )}

                        <button
                          type="submit"
                          disabled={
                            submitting ||
                            !response.trim() ||
                            (requiresFollowUp && !followUpReason.trim())
                          }
                          className={BTN_PRIMARY}
                        >
                          {submitting
                            ? "Saving response..."
                            : "Save response and continue"}
                        </button>
                      </form>
                    )}
                  </>
                )}
              </div>

              {submitMessage && (
                <Notice tone="success" message={submitMessage} />
              )}

              {discovery.whatAmIMissing?.length > 0 && (
                <div>
                  <h3 className="text-[15px] font-semibold text-[#14201E]">
                    What am I missing?
                  </h3>

                  <ul className="mt-3 space-y-2">
                    {discovery.whatAmIMissing.map((item) => (
                      <li
                        key={`${item.topic}-${item.type}`}
                        className={`rounded-lg border px-4 py-3 text-[14px] ${TONES.warning}`}
                      >
                        <p className="font-medium">{item.message}</p>
                        <p className="mt-0.5">{item.reason}</p>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </>
        )}
      </Card>

      {/* ================================================
        COVERAGE BLUEPRINT
    ================================================ */}

      <Card>
        <CardHeader
          phase="Phase 1 · Coverage Blueprint"
          title="Review the member’s coverage picture"
          description="Generate the Blueprint from recorded discovery, verify outstanding information, and record a review decision."
          action={
            <button
              type="button"
              onClick={() => loadBlueprintWorkspace(selectedCase._id)}
              disabled={blueprintLoading || blueprintActionLoading}
              className={BTN_SECONDARY}
            >
              Refresh Blueprint
            </button>
          }
        />

        {blueprintLoading && <LoadingRows label="Loading Coverage Blueprint" />}

        {(blueprintError || blueprintMessage) && (
          <div className="space-y-3 px-6 pt-5">
            {blueprintError && <Notice tone="error" message={blueprintError} />}
            {blueprintMessage && (
              <Notice tone="success" message={blueprintMessage} />
            )}
          </div>
        )}

        {!blueprintLoading && !blueprint && (
          <div className="px-6 py-14 text-center">
            <p className="text-[15px] font-semibold text-[#14201E]">
              No Coverage Blueprint yet
            </p>

            <p className="mx-auto mt-1 max-w-md text-[14px] text-[#5E6B68]">
              Generate the Blueprint after the required discovery topics have
              been captured. The backend checks whether generation is allowed.
            </p>

            {!isCompleted && (
              <button
                type="button"
                onClick={handleGenerateBlueprint}
                disabled={blueprintActionLoading || !discoveryComplete}
                className={`${BTN_PRIMARY} mt-5`}
              >
                {blueprintActionLoading
                  ? "Generating..."
                  : "Generate Coverage Blueprint"}
              </button>
            )}

            {!discoveryComplete && (
              <p className="mt-3 text-[13px] text-[#5E6B68]">
                Complete Guided Discovery first.
              </p>
            )}
          </div>
        )}

        {!blueprintLoading && blueprint && (
          <>
            <MetricStrip
              aria-label="Blueprint summary"
              items={[
                {
                  label: "Information gaps",
                  value: blueprint.informationGaps?.length || 0,
                },
                { label: "Unresolved gaps", value: unresolvedGaps.length },
                {
                  label: "Review status",
                  value: formatLabel(blueprint.reviewStatus),
                },
                {
                  label: "Verification",
                  value: unresolvedGaps.length === 0 ? "Complete" : "Pending",
                },
              ]}
            />

            <dl className="grid divide-y divide-[#E8EDEA] border-b border-[#E8EDEA] lg:grid-cols-2 lg:divide-y-0">
              <BlueprintField
                label="Member priorities"
                value={blueprint.memberPriorities}
              />
              <BlueprintField
                label="Current coverage"
                value={blueprint.currentCoverage}
                divided
              />
              <BlueprintField
                label="Healthcare providers"
                value={blueprint.providerNeeds}
                topBorder
              />
              <BlueprintField
                label="Prescription needs"
                value={blueprint.prescriptionNeeds}
                divided
                topBorder
              />
              <div className="lg:col-span-2 lg:border-t lg:border-[#E8EDEA]">
                <BlueprintField
                  label="Member concerns"
                  value={blueprint.memberConcerns}
                />
              </div>
            </dl>

            {/* INFORMATION GAPS */}
            <div className="border-b border-[#E8EDEA] px-6 py-5">
              <h3
                className="text-[1.125rem] leading-tight text-[#14201E]"
                style={SERIF}
              >
                Information gaps and verification
              </h3>

              <p className="mt-1 text-[14px] text-[#5E6B68]">
                Record what was verified and where the information came from. Do
                not mark a gap resolved without both fields.
              </p>
            </div>

            {blueprint.informationGaps?.length === 0 && (
              <p className="px-6 py-8 text-center text-[14px] text-[#5E6B68]">
                No information gaps are recorded for this Blueprint.
              </p>
            )}

            <div className="divide-y divide-[#E8EDEA]">
              {blueprint.informationGaps?.map((gap) => {
                const form = gapForms[gap._id] || {};

                const locked =
                  isBlueprintApproved || blueprintActionLoading || isCompleted;

                return (
                  <div key={gap._id} className="px-6 py-5">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h4 className="text-[15px] font-medium capitalize text-[#14201E]">
                          {formatLabel(gap.field)}
                        </h4>

                        <p className="mt-0.5 text-[14px] leading-6 text-[#5E6B68]">
                          {gap.reason ||
                            "Additional information or verification is required."}
                        </p>
                      </div>

                      <StatusPill status={gap.status} />
                    </div>

                    {gap.status === "resolved" && (
                      <div
                        className={`mt-3 rounded-lg border px-4 py-3 text-[14px] ${TONES.success}`}
                      >
                        <p>
                          <span className="font-semibold">Evidence:</span>{" "}
                          {gap.verificationEvidence}
                        </p>

                        <p className="mt-1">
                          <span className="font-semibold">Source:</span>{" "}
                          {gap.verificationSource}
                        </p>
                      </div>
                    )}

                    <div className="mt-4 grid gap-4 md:grid-cols-2">
                      <Field label="Verification status">
                        <select
                          value={form.status || gap.status}
                          disabled={locked}
                          onChange={(event) =>
                            updateGapForm(gap._id, "status", event.target.value)
                          }
                          className={FIELD}
                        >
                          <option value="missing">Missing</option>
                          <option value="pending_verification">
                            Pending verification
                          </option>
                          <option value="resolved">Resolved</option>
                        </select>
                      </Field>

                      <Field label="Verification source">
                        <input
                          value={form.verificationSource ?? ""}
                          disabled={locked}
                          onChange={(event) =>
                            updateGapForm(
                              gap._id,
                              "verificationSource",
                              event.target.value,
                            )
                          }
                          placeholder="e.g. member-provided document or approved source"
                          className={FIELD}
                        />
                      </Field>

                      <div className="md:col-span-2">
                        <Field label="Verification evidence">
                          <textarea
                            value={form.verificationEvidence ?? ""}
                            disabled={locked}
                            onChange={(event) =>
                              updateGapForm(
                                gap._id,
                                "verificationEvidence",
                                event.target.value,
                              )
                            }
                            rows={2}
                            placeholder="Describe what was verified. Avoid unnecessary sensitive information."
                            className={FIELD}
                          />
                        </Field>
                      </div>
                    </div>

                    {!isBlueprintApproved && !isCompleted && (
                      <button
                        type="button"
                        onClick={() => handleSaveGap(gap)}
                        disabled={blueprintActionLoading}
                        className={`${BTN_SECONDARY} mt-4`}
                      >
                        {blueprintActionLoading
                          ? "Saving..."
                          : "Save verification"}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>

            {/* BLUEPRINT REVIEW */}
            <div className="space-y-4 border-t border-[#D9DFDB] px-6 py-6">
              <div>
                <h3
                  className="text-[1.125rem] leading-tight text-[#14201E]"
                  style={SERIF}
                >
                  Blueprint review
                </h3>

                <p className="mt-1 text-[14px] text-[#5E6B68]">
                  Approval is only available when all information gaps have been
                  resolved.
                </p>
              </div>

              {isBlueprintApproved ? (
                <>
                  <Notice
                    tone="success"
                    message="This Coverage Blueprint is approved."
                  />

                  {!isCompleted && (
                    <button
                      type="button"
                      onClick={handleReopenBlueprint}
                      disabled={blueprintActionLoading}
                      className={BTN_SECONDARY}
                    >
                      Reopen for changes
                    </button>
                  )}
                </>
              ) : !isCompleted ? (
                <form
                  onSubmit={handleReviewBlueprint}
                  className="flex flex-col gap-4 sm:flex-row sm:items-end"
                >
                  <div className="flex-1">
                    <Field label="Review decision" htmlFor="review-decision">
                      <select
                        id="review-decision"
                        value={reviewDecision}
                        onChange={(event) =>
                          setReviewDecision(event.target.value)
                        }
                        className={FIELD}
                      >
                        <option value="approved">Approve Blueprint</option>
                        <option value="changes_required">
                          Request changes
                        </option>
                      </select>
                    </Field>
                  </div>

                  <button
                    type="submit"
                    disabled={
                      blueprintActionLoading ||
                      (reviewDecision === "approved" &&
                        unresolvedGaps.length > 0)
                    }
                    className={BTN_PRIMARY}
                  >
                    {blueprintActionLoading
                      ? "Submitting review..."
                      : "Submit review decision"}
                  </button>
                </form>
              ) : (
                <p className="text-[14px] text-[#5E6B68]">
                  This Blueprint is displayed in read-only mode because the
                  consultation is completed.
                </p>
              )}

              {reviewDecision === "approved" &&
                unresolvedGaps.length > 0 &&
                !isBlueprintApproved &&
                !isCompleted && (
                  <Notice
                    tone="warning"
                    message={`Resolve all ${unresolvedGaps.length} outstanding gap(s) before approving.`}
                  />
                )}
            </div>
          </>
        )}
      </Card>

      {/* ================================================
        VERIFICATION WORKSPACE
    ================================================ */}

      {isInVerification && (
        <Card>
          <CardHeader
            phase="Phase 1 · Verification"
            title="Verify the member's information"
            description="Review information captured during Discovery, record supporting evidence and identify outstanding verification requirements."
            action={
              <button
                type="button"
                onClick={() => loadVerification(selectedCase._id)}
                disabled={verificationLoading}
                className={BTN_SECONDARY}
              >
                Refresh verification
              </button>
            }
          />

          {(isCompleted || verificationError || verificationMessage) && (
            <div className="space-y-3 px-6 pt-5">
              {isCompleted && (
                <Notice
                  tone="success"
                  message="This Verification assessment is read-only. The consultation has already been completed."
                />
              )}
              {verificationError && (
                <Notice tone="error" message={verificationError} />
              )}
              {verificationMessage && (
                <Notice tone="success" message={verificationMessage} />
              )}
            </div>
          )}

          {verificationLoading && (
            <LoadingRows label="Loading Verification workspace" />
          )}

          {!verificationLoading && verification && (
            <>
              <div className="mt-5">
                <MetricStrip
                  aria-label="Verification summary"
                  items={[
                    {
                      label: "Total checks",
                      value: verification.summary?.total ?? 0,
                    },
                    {
                      label: "Verified",
                      value: verification.summary?.verified ?? 0,
                      dot: "bg-[#1F9E86]",
                    },
                    {
                      label: "Outstanding",
                      value: verification.summary?.outstanding ?? 0,
                      dot: "bg-[#F2B84B]",
                    },
                    {
                      label: "Follow-up required",
                      value: verification.summary?.requiresFollowUp ?? 0,
                    },
                  ]}
                />
              </div>

              <div className="border-b border-[#E8EDEA] px-6 py-5">
                <div className="mb-2 flex justify-between text-[14px]">
                  <span className="text-[#5E6B68]">Verification progress</span>

                  <span className="font-semibold text-[#14201E]">
                    {verification.summary?.verified ?? 0}/
                    {verification.summary?.total ?? 0}
                  </span>
                </div>

                <div
                  className="h-1.5 overflow-hidden rounded-full bg-[#EEF1EF]"
                  role="progressbar"
                  aria-valuenow={verification.summary?.verified ?? 0}
                  aria-valuemin={0}
                  aria-valuemax={verification.summary?.total ?? 0}
                  aria-label="Verification progress"
                >
                  <div
                    className="h-full rounded-full bg-[#1F9E86] transition-all motion-reduce:transition-none"
                    style={{
                      width: `${
                        verification.summary?.total
                          ? (verification.summary.verified /
                              verification.summary.total) *
                            100
                          : 0
                      }%`,
                    }}
                  />
                </div>
              </div>

              <div className="divide-y divide-[#E8EDEA]">
                {verification.items?.map((item) => {
                  const form = verificationForms[item.topic] || {};
                  const saving = Boolean(verificationSaving[item.topic]);
                  const locked = isCompleted || saving;

                  return (
                    <div key={item.topic} className="px-6 py-5">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0">
                          <h3 className="text-[15px] font-medium text-[#14201E]">
                            {item.label}
                          </h3>

                          <p className="mt-0.5 text-[14px] leading-6 text-[#5E6B68]">
                            {item.description}
                          </p>
                        </div>

                        <StatusPill status={item.status} />
                      </div>

                      <div className="mt-4 grid gap-4 md:grid-cols-2">
                        <Field
                          label="Verification status"
                          htmlFor={`verification-status-${item.topic}`}
                        >
                          <select
                            id={`verification-status-${item.topic}`}
                            value={form.status || "pending"}
                            disabled={locked}
                            onChange={(event) =>
                              updateVerificationForm(
                                item.topic,
                                "status",
                                event.target.value,
                              )
                            }
                            className={FIELD}
                          >
                            <option value="pending">Pending</option>
                            <option value="in_progress">In progress</option>
                            <option value="verified">Verified</option>
                            <option value="requires_follow_up">
                              Requires follow-up
                            </option>
                          </select>
                        </Field>

                        <Field
                          label="Verification source"
                          htmlFor={`verification-source-${item.topic}`}
                        >
                          <select
                            id={`verification-source-${item.topic}`}
                            value={form.source || ""}
                            disabled={locked}
                            onChange={(event) =>
                              updateVerificationForm(
                                item.topic,
                                "source",
                                event.target.value,
                              )
                            }
                            className={FIELD}
                          >
                            <option value="">Select source</option>

                            {item.acceptedSources?.map((source) => (
                              <option key={source} value={source}>
                                {formatLabel(source)}
                              </option>
                            ))}
                          </select>
                        </Field>

                        <div className="md:col-span-2">
                          <Field
                            label="Verification evidence"
                            htmlFor={`verification-evidence-${item.topic}`}
                          >
                            <textarea
                              id={`verification-evidence-${item.topic}`}
                              value={form.evidence || ""}
                              disabled={locked}
                              onChange={(event) =>
                                updateVerificationForm(
                                  item.topic,
                                  "evidence",
                                  event.target.value,
                                )
                              }
                              rows={3}
                              placeholder="Describe what was checked and what was established..."
                              className={FIELD}
                            />
                          </Field>
                        </div>

                        <div className="md:col-span-2">
                          <Field
                            label="Additional notes"
                            htmlFor={`verification-notes-${item.topic}`}
                          >
                            <textarea
                              id={`verification-notes-${item.topic}`}
                              value={form.notes || ""}
                              disabled={locked}
                              onChange={(event) =>
                                updateVerificationForm(
                                  item.topic,
                                  "notes",
                                  event.target.value,
                                )
                              }
                              rows={2}
                              placeholder="Add relevant observations..."
                              className={FIELD}
                            />
                          </Field>
                        </div>

                        {form.status === "requires_follow_up" && (
                          <div className="md:col-span-2">
                            <Field
                              label="Follow-up reason"
                              htmlFor={`verification-followup-${item.topic}`}
                            >
                              <textarea
                                id={`verification-followup-${item.topic}`}
                                value={form.followUpReason || ""}
                                disabled={locked}
                                onChange={(event) =>
                                  updateVerificationForm(
                                    item.topic,
                                    "followUpReason",
                                    event.target.value,
                                  )
                                }
                                rows={2}
                                placeholder="Explain what still needs to be checked..."
                                className={FIELD}
                              />
                            </Field>
                          </div>
                        )}
                      </div>

                      {item.status === "verified" && item.verifiedAt && (
                        <div
                          className={`mt-4 rounded-lg border px-4 py-3 text-[13px] ${TONES.success}`}
                        >
                          <p>
                            <span className="font-semibold">Verified on:</span>{" "}
                            {new Date(item.verifiedAt).toLocaleString()}
                          </p>

                          {item.verifiedBy && (
                            <p className="mt-1">
                              <span className="font-semibold">
                                Verified by:
                              </span>{" "}
                              {typeof item.verifiedBy === "object"
                                ? item.verifiedBy.name ||
                                  item.verifiedBy.email ||
                                  "Recorded advocate"
                                : "Recorded advocate"}
                            </p>
                          )}
                        </div>
                      )}

                      {!isCompleted && (
                        <div className="mt-4 flex justify-end">
                          <button
                            type="button"
                            onClick={() => handleSaveVerification(item)}
                            disabled={saving}
                            className={BTN_PRIMARY}
                          >
                            {saving ? "Saving..." : "Save verification"}
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* READINESS */}
              <div className="space-y-4 border-t border-[#D9DFDB] px-6 py-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h3
                    className="text-[1.125rem] leading-tight text-[#14201E]"
                    style={SERIF}
                  >
                    Verification readiness
                  </h3>

                  <StatusPill status={verification.readiness} />
                </div>

                {verification.blockers?.length > 0 && (
                  <div>
                    <p className="text-[14px] font-semibold text-[#14201E]">
                      Outstanding requirements
                    </p>

                    <ul className="mt-3 space-y-2">
                      {verification.blockers.map((blocker) => (
                        <li
                          key={blocker.topic}
                          className={`rounded-lg border px-4 py-3 ${TONES.warning}`}
                        >
                          <p className="text-[14px] font-semibold">
                            {blocker.label}
                          </p>
                          <p className="mt-0.5 text-[14px]">{blocker.reason}</p>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {verification.summary?.complete && (
                  <Notice
                    tone="success"
                    message={
                      isCompleted
                        ? "All configured Verification checks passed. This consultation has been completed."
                        : "All configured Verification checks have passed. You can now complete this consultation."
                    }
                  />
                )}
              </div>

              {/* FINAL ACTION */}
              {!isCompleted && (
                <div className="space-y-4 border-t border-[#D9DFDB] px-6 py-6">
                  <div>
                    <h3
                      className="text-[1.125rem] leading-tight text-[#14201E]"
                      style={SERIF}
                    >
                      Complete consultation
                    </h3>

                    <p className="mt-1 max-w-2xl text-[14px] leading-6 text-[#5E6B68]">
                      Once all required Verification checks have passed, you can
                      close this consultation. The backend will independently
                      validate all requirements before completing the case.
                    </p>
                  </div>

                  {completionError && (
                    <Notice tone="error" message={completionError} />
                  )}

                  {completionMessage && (
                    <Notice tone="success" message={completionMessage} />
                  )}

                  <button
                    type="button"
                    onClick={handleCompleteVerification}
                    disabled={
                      completionLoading ||
                      !verification.summary?.complete ||
                      selectedCase.stage !== "verification"
                    }
                    className={BTN_PRIMARY}
                  >
                    {completionLoading
                      ? "Completing consultation..."
                      : "Complete consultation"}
                  </button>

                  {!verification.summary?.complete && (
                    <p className="text-[14px] text-[#7A5A12]">
                      Complete all {verification.summary?.outstanding ?? 0}{" "}
                      outstanding verification check(s) before closing this
                      consultation.
                    </p>
                  )}
                </div>
              )}

              {isCompleted && (
                <div className="border-t border-[#D9DFDB] px-6 py-6">
                  <Notice
                    tone="success"
                    title="Consultation successfully completed"
                    message="All required Verification checks have passed. This consultation is now closed, and its Verification records remain available for review. Final status: Completed."
                  />
                </div>
              )}
            </>
          )}
        </Card>
      )}

      {/* ================================================
        DECISION GATE
    ================================================ */}

      <Card>
        <CardHeader
          phase="Phase 1 · Decision Gate"
          title="Readiness and blockers"
          description="This gate checks Discovery, Blueprint existence, information-gap resolution and Blueprint approval."
          action={
            <button
              type="button"
              onClick={() => loadDecisionGate(selectedCase._id)}
              disabled={decisionGateLoading || transitionLoading}
              className={BTN_SECONDARY}
            >
              Refresh readiness
            </button>
          }
        />

        {decisionGateLoading && <LoadingRows label="Checking readiness" />}

        {(decisionGateError || transitionError || transitionMessage) && (
          <div className="space-y-3 px-6 pt-5">
            {decisionGateError && (
              <Notice tone="error" message={decisionGateError} />
            )}
            {transitionError && (
              <Notice tone="error" message={transitionError} />
            )}
            {transitionMessage && (
              <Notice tone="success" message={transitionMessage} />
            )}
          </div>
        )}

        {!decisionGateLoading && decisionGate && (
          <>
            <div className="px-6 pt-5">
              <div
                className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border px-5 py-4 ${
                  decisionGate.readiness === "ready"
                    ? TONES.success
                    : TONES.warning
                }`}
              >
                <div>
                  <p className="text-[14px]">Technical readiness</p>

                  <p
                    className="mt-1 text-[1.75rem] capitalize leading-none tracking-tight"
                    style={SERIF}
                  >
                    {formatLabel(decisionGate.readiness)}
                  </p>
                </div>

                <StatusPill status={decisionGate.readiness} />
              </div>
            </div>

            <ul className="mt-5 divide-y divide-[#E8EDEA] border-y border-[#E8EDEA]">
              {[
                ["Discovery complete", decisionGate.checks?.discoveryComplete],
                ["Blueprint generated", decisionGate.checks?.blueprintExists],
                [
                  "Information gaps resolved",
                  decisionGate.checks?.informationGapsResolved,
                ],
                ["Blueprint approved", decisionGate.checks?.blueprintApproved],
              ].map(([label, passed]) => (
                <li
                  key={label}
                  className="flex items-center justify-between gap-3 px-6 py-3.5"
                >
                  <span className="flex items-center gap-3 text-[14px] font-medium text-[#14201E]">
                    <span
                      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${
                        passed
                          ? "bg-[#E3F1EC] text-[#14594F]"
                          : "bg-[#FDF6E3] text-[#7A5A12]"
                      }`}
                      aria-hidden="true"
                    >
                      <svg
                        viewBox="0 0 24 24"
                        className="h-3.5 w-3.5"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        {passed ? (
                          <path d="m5 12.5 4.5 4.5L19 7.5" />
                        ) : (
                          <path d="M12 7v6M12 16.8h.01" />
                        )}
                      </svg>
                    </span>

                    {label}
                  </span>

                  <span className="text-[13px] text-[#5E6B68]">
                    {passed ? "Passed" : "Not yet"}
                  </span>
                </li>
              ))}
            </ul>

            <div className="space-y-5 px-6 py-6">
              {decisionGate.blockers?.length > 0 && (
                <div>
                  <h3 className="text-[15px] font-semibold text-[#14201E]">
                    Current blockers
                  </h3>

                  <ul className="mt-3 space-y-2">
                    {decisionGate.blockers.map((blocker, index) => (
                      <li
                        key={`${index}-${blocker}`}
                        className={`rounded-lg border px-4 py-3 text-[14px] ${TONES.warning}`}
                      >
                        {blocker}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {decisionGate.nextActions?.length > 0 && (
                <div>
                  <h3 className="text-[15px] font-semibold text-[#14201E]">
                    Recommended next actions
                  </h3>

                  <ol className="mt-3 list-decimal space-y-2 pl-5 text-[14px] leading-6 text-[#5E6B68]">
                    {decisionGate.nextActions.map((action, index) => (
                      <li key={`${index}-${action}`}>{action}</li>
                    ))}
                  </ol>
                </div>
              )}

              <Notice
                tone="warning"
                title="SOA requirements need confirmation"
                message={
                  (decisionGate.soa?.message ||
                    "Confirm SOA requirements against Sure Path’s approved business rules before enforcing them.") +
                  ` Current SOA status: ${formatLabel(decisionGate.soa?.status)}.`
                }
              />

              {selectedCase.stage === "discovery" && (
                <div className="border-t border-[#E8EDEA] pt-5">
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <h3
                        className="text-[1.125rem] leading-tight text-[#14201E]"
                        style={SERIF}
                      >
                        Move to Verification
                      </h3>

                      <p className="mt-1 max-w-xl text-[14px] leading-6 text-[#5E6B68]">
                        Move this consultation into Verification after all
                        currently implemented Decision Gate requirements pass.
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={handleMoveToVerification}
                      disabled={!canMoveToVerification}
                      className={`${BTN_PRIMARY} whitespace-nowrap`}
                    >
                      {transitionLoading
                        ? "Moving to Verification..."
                        : "Move to Verification"}
                    </button>
                  </div>

                  {!canMoveToVerification && (
                    <p className="mt-3 text-[14px] text-[#7A5A12]">
                      {decisionGate.readiness !== "ready"
                        ? "Resolve the Decision Gate blockers before entering Verification."
                        : "Waiting for readiness evaluation to finish."}
                    </p>
                  )}

                  {decisionGate.readiness === "ready" && (
                    <p className="mt-3 text-[13px] leading-5 text-[#5E6B68]">
                      The backend will independently evaluate readiness again
                      before allowing this transition.
                    </p>
                  )}
                </div>
              )}

              {selectedCase.stage === "verification" && (
                <Notice
                  tone="success"
                  title="This consultation has entered Verification."
                  message="Complete the Verification requirements above."
                />
              )}

              {isCompleted && (
                <Notice
                  tone="success"
                  title="Workflow completed"
                  message="This consultation has completed the Verification stage and is now closed."
                />
              )}
            </div>
          </>
        )}
      </Card>
    </Shell>
  );
}

// ======================================================
// DESIGN TOKENS
// ink #0F2F2C · teal #1F9E86 · amber #F2B84B
// line #D9DFDB · divider #E8EDEA · muted #5E6B68
// ======================================================

const FONT_IMPORT =
  "@import url('https://fonts.googleapis.com/css2?family=Figtree:wght@400;500;600;700&family=Newsreader:opsz,wght@6..72,500;6..72,600&display=swap');";

const SERIF = { fontFamily: "'Newsreader', Georgia, serif", fontWeight: 600 };

const BTN_BASE =
  "inline-flex items-center justify-center rounded-lg px-4 py-2.5 text-[14px] font-semibold transition-colors focus:outline-none focus-visible:ring-4 focus-visible:ring-[#F2B84B]/50 disabled:cursor-not-allowed disabled:opacity-50";

const BTN_PRIMARY = `${BTN_BASE} bg-[#0F2F2C] text-white hover:bg-[#1B4A45] disabled:hover:bg-[#0F2F2C]`;

const BTN_SECONDARY = `${BTN_BASE} border border-[#D9DFDB] bg-white text-[#0F2F2C] hover:bg-[#F7F9F8] disabled:hover:bg-white`;

const BTN_DANGER = `${BTN_BASE} border border-red-200 bg-white text-red-700 hover:bg-red-50 disabled:hover:bg-white`;

const FIELD =
  "w-full rounded-lg border border-[#D9DFDB] bg-white px-3 py-2.5 text-[14px] text-[#14201E] placeholder:text-[#8A9693] focus:border-[#1F9E86] focus:outline-none focus:ring-4 focus:ring-[#F2B84B]/40 disabled:cursor-not-allowed disabled:bg-[#F7F9F8] disabled:text-[#5E6B68]";

const TONES = {
  success: "border-[#BFE0D6] bg-[#E3F1EC] text-[#14594F]",
  warning: "border-[#F0DDA8] bg-[#FDF6E3] text-[#7A5A12]",
  error: "border-red-200 bg-red-50 text-red-800",
};

// ======================================================
// LAYOUT
// ======================================================

function Shell({ children }) {
  return (
    <div
      className="space-y-6"
      style={{ fontFamily: "'Figtree', ui-sans-serif, system-ui, sans-serif" }}
    >
      <style>{FONT_IMPORT}</style>
      {children}
    </div>
  );
}

function Card({ children }) {
  return (
    <section className="overflow-hidden rounded-xl border border-[#D9DFDB] bg-white">
      {children}
    </section>
  );
}

function CardHeader({ phase, title, description, action }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#D9DFDB] px-6 py-5">
      <div className="min-w-0">
        {phase && <p className="text-[13px] text-[#5E6B68]">{phase}</p>}

        <h2
          className="mt-0.5 text-[1.25rem] leading-tight tracking-tight text-[#14201E]"
          style={SERIF}
        >
          {title}
        </h2>

        {description && (
          <p className="mt-0.5 max-w-3xl text-[14px] leading-6 text-[#5E6B68]">
            {description}
          </p>
        )}
      </div>

      {action}
    </div>
  );
}

// Key figures in one divided strip, as on the dashboard.
function MetricStrip({ items, flush = false, ...rest }) {
  const cols = items.length === 3 ? "lg:grid-cols-3" : "lg:grid-cols-4";

  return (
    <dl
      {...rest}
      className={`grid grid-cols-2 divide-[#D9DFDB] ${cols} lg:divide-x ${
        flush ? "border-b" : "border-b"
      } border-[#D9DFDB]`}
    >
      {items.map((item, i) => {
        const isText = typeof item.value === "string";

        return (
          <div
            key={item.label}
            className={
              "px-6 py-5 " +
              (i % 2 === 1 ? "border-l border-[#D9DFDB] lg:border-l-0 " : "") +
              (i > 1 ? "border-t border-[#D9DFDB] lg:border-t-0" : "")
            }
          >
            <dt className="flex items-center gap-2 text-[14px] text-[#5E6B68]">
              {item.dot && (
                <span
                  className={`h-2 w-2 rounded-full ${item.dot}`}
                  aria-hidden="true"
                />
              )}
              {item.label}
            </dt>

            <dd
              className={`mt-2 capitalize leading-none tracking-tight text-[#14201E] ${
                isText && !/^\d+\/\d+$/.test(item.value)
                  ? "text-[1.375rem]"
                  : "text-[2.25rem]"
              }`}
              style={SERIF}
            >
              {item.value}
            </dd>
          </div>
        );
      })}
    </dl>
  );
}

function LoadingRows({ label }) {
  return (
    <div className="divide-y divide-[#E8EDEA]" aria-busy="true">
      {[0, 1].map((n) => (
        <div key={n} className="space-y-2 px-6 py-4">
          <div className="h-3.5 w-48 animate-pulse rounded bg-[#EEF1EF] motion-reduce:animate-none" />
          <div className="h-3 w-32 animate-pulse rounded bg-[#F3F6F4] motion-reduce:animate-none" />
        </div>
      ))}
      <span className="sr-only">{label}</span>
    </div>
  );
}

// ======================================================
// FIELDS
// ======================================================

function Field({ label, htmlFor, children }) {
  return (
    <div>
      <label
        htmlFor={htmlFor}
        className="mb-1.5 block text-[14px] font-medium text-[#14201E]"
      >
        {label}
      </label>
      {children}
    </div>
  );
}

function BlueprintField({ label, value, divided = false, topBorder = false }) {
  return (
    <div
      className={`px-6 py-4 ${
        divided ? "lg:border-l lg:border-[#E8EDEA]" : ""
      } ${topBorder ? "lg:border-t lg:border-[#E8EDEA]" : ""}`}
    >
      <dt className="text-[14px] text-[#5E6B68]">{label}</dt>

      <dd className="mt-1 whitespace-pre-wrap text-[14px] leading-6 text-[#14201E]">
        {value?.trim() || "No response recorded."}
      </dd>
    </div>
  );
}

// ======================================================
// NOTICE (error, success, warning)
// ======================================================

function Notice({ tone = "success", title, message }) {
  const isError = tone === "error";

  return (
    <div
      role={isError ? "alert" : "status"}
      className={`flex gap-3 rounded-lg border px-4 py-3 text-[14px] leading-5 ${TONES[tone]}`}
    >
      <svg
        viewBox="0 0 24 24"
        className="mt-0.5 h-4 w-4 shrink-0"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        {tone === "success" ? (
          <>
            <circle cx="12" cy="12" r="9" />
            <path d="m8.5 12.3 2.4 2.4 4.6-4.9" />
          </>
        ) : (
          <>
            <circle cx="12" cy="12" r="9" />
            <path d="M12 7.5v5M12 16.2h.01" />
          </>
        )}
      </svg>

      <div className="min-w-0">
        {title && <p className="font-semibold">{title}</p>}
        <p className={title ? "mt-0.5" : ""}>{message}</p>
      </div>
    </div>
  );
}

// ======================================================
// STATUS PILL
// ======================================================

const PILL_TONES = {
  teal: { pill: "bg-[#E3F1EC] text-[#14594F]", dot: "bg-[#1F9E86]" },
  amber: { pill: "bg-[#FDF6E3] text-[#7A5A12]", dot: "bg-[#F2B84B]" },
  ink: { pill: "bg-[#E4EAE8] text-[#0F2F2C]", dot: "bg-[#0F2F2C]" },
  neutral: { pill: "bg-[#EEF1EF] text-[#5E6B68]", dot: "bg-[#8A9693]" },
};

const STATUS_TONE = {
  // Discovery
  captured: "teal",
  missing: "neutral",
  needs_clarification: "amber",

  // Blueprint
  resolved: "teal",
  pending_verification: "amber",
  approved: "ink",
  changes_required: "amber",
  not_reviewed: "neutral",
  in_review: "teal",

  // Decision Gate
  ready: "teal",
  blocked: "amber",

  // Verification
  pending: "neutral",
  in_progress: "teal",
  verified: "teal",
  requires_follow_up: "amber",

  // Advocate assignment
  assigned: "ink",
};

const STATUS_LABEL = {
  captured: "Captured",
  missing: "Missing",
  needs_clarification: "Needs clarification",
  resolved: "Resolved",
  pending_verification: "Pending verification",
  approved: "Approved",
  changes_required: "Changes required",
  not_reviewed: "Not reviewed",
  in_review: "In review",
  ready: "Ready",
  blocked: "Blocked",
  pending: "Pending",
  in_progress: "In progress",
  verified: "Verified",
  requires_follow_up: "Requires follow-up",
  assigned: "Assigned",
};

function StatusPill({ status }) {
  const tone = PILL_TONES[STATUS_TONE[status]] || PILL_TONES.neutral;

  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1 text-[12px] font-semibold ${tone.pill}`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${tone.dot}`}
        aria-hidden="true"
      />
      {STATUS_LABEL[status] || formatLabel(status)}
    </span>
  );
}
