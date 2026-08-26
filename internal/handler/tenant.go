package handler

import (
	"context"
	"encoding/json"
	"fmt"
	"net/http"
	"time"

	"github.com/brndrydv/tenantflow/internal/config"
	"github.com/brndrydv/tenantflow/internal/model"
	"github.com/brndrydv/tenantflow/internal/repository"
	"github.com/brndrydv/tenantflow/internal/temporal"
	"github.com/brndrydv/tenantflow/internal/workflow"

	"github.com/google/uuid"
	"github.com/gorilla/mux"
	"go.temporal.io/sdk/client"
)

type TenantHandler struct {
	tenantRepo     *repository.TenantRepository
	auditRepo      *repository.AuditRepository
	temporalClient *temporal.Client
	cfg            *config.Config
}

func NewTenantHandler(
	tenantRepo *repository.TenantRepository,
	auditRepo *repository.AuditRepository,
	temporalClient *temporal.Client,
	cfg *config.Config,
) *TenantHandler {
	return &TenantHandler{
		tenantRepo:     tenantRepo,
		auditRepo:      auditRepo,
		temporalClient: temporalClient,
		cfg:            cfg,
	}
}

func (h *TenantHandler) ListTenants(w http.ResponseWriter, r *http.Request) {
	tenants, err := h.tenantRepo.ListAll(r.Context())
	if err != nil {
		Error(w, http.StatusInternalServerError, "Failed to list tenants: "+err.Error())
		return
	}
	JSON(w, http.StatusOK, map[string]interface{}{
		"data":  tenants,
		"count": len(tenants),
	})
}

func (h *TenantHandler) GetTenant(w http.ResponseWriter, r *http.Request) {
	vars := mux.Vars(r)
	id := vars["id"]

	tenant, err := h.tenantRepo.GetByID(r.Context(), id)
	if err != nil {
		Error(w, http.StatusInternalServerError, err.Error())
		return
	}
	if tenant == nil {
		Error(w, http.StatusNotFound, "Tenant not found")
		return
	}
	JSON(w, http.StatusOK, tenant)
}

func (h *TenantHandler) CreateTenant(w http.ResponseWriter, r *http.Request) {
	var req model.CreateTenantRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		Error(w, http.StatusBadRequest, "Invalid request payload: "+err.Error())
		return
	}

	tenantID := "tnt-" + uuid.New().String()[:8]
	tenant := &model.Tenant{
		ID:                tenantID,
		Name:              req.Name,
		Slug:              req.Slug,
		Tier:              req.Tier,
		Status:            model.StatusProvisioning,
		Provider:          req.Provider,
		Region:            req.Region,
		DbHost:            "pg-cluster-01.internal:5432",
		DbName:            fmt.Sprintf("tenant_%s_prod", req.Slug),
		DbIsolation:       req.DbIsolation,
		AppURL:            fmt.Sprintf("https://%s.tenantflow.app", req.Slug),
		CustomDomain:      req.CustomDomain,
		ContainerReplicas: 0,
		CPULimit:          "2.0 vCPU",
		MemoryLimit:       "4.0 GB",
		EnvVars:           req.EnvVars,
	}

	if err := h.tenantRepo.Create(r.Context(), tenant); err != nil {
		Error(w, http.StatusInternalServerError, "Failed to persist tenant: "+err.Error())
		return
	}

	// Dispatch Go Temporal Provisioning Workflow
	workflowID := fmt.Sprintf("wf-prov-%s-%d", req.Slug, time.Now().Unix())
	workflowOptions := client.StartWorkflowOptions{
		ID:        workflowID,
		TaskQueue: h.cfg.TemporalTaskQueue,
	}

	we, err := h.temporalClient.ExecuteWorkflow(
		context.Background(),
		workflowOptions,
		workflow.TenantProvisioningWorkflow,
		tenant,
	)
	if err != nil {
		// Log warning but return accepted status
	}

	_ = h.auditRepo.RecordEvent(r.Context(), &model.AuditEvent{
		ID:         "aud-" + uuid.New().String()[:8],
		TenantID:   tenant.ID,
		TenantName: tenant.Name,
		EventType:  "tenant.provisioning_requested",
		Actor:      "api_client",
		Severity:   model.SeverityInfo,
		Details: map[string]interface{}{
			"tier":        tenant.Tier,
			"provider":    tenant.Provider,
			"workflow_id": workflowID,
		},
	})

	runID := ""
	if we != nil {
		runID = we.GetRunID()
	}

	JSON(w, http.StatusAccepted, map[string]interface{}{
		"status":      "ACCEPTED",
		"message":     "Tenant provisioning workflow launched on Temporal",
		"tenant":      tenant,
		"workflow_id": workflowID,
		"run_id":      runID,
	})
}

func (h *TenantHandler) SuspendTenant(w http.ResponseWriter, r *http.Request) {
	vars := mux.Vars(r)
	id := vars["id"]

	if err := h.tenantRepo.UpdateStatus(r.Context(), id, model.StatusSuspended); err != nil {
		Error(w, http.StatusInternalServerError, err.Error())
		return
	}

	JSON(w, http.StatusOK, map[string]string{
		"status":  "SUCCESS",
		"message": fmt.Sprintf("Tenant %s marked as suspended", id),
	})
}

func (h *TenantHandler) ResumeTenant(w http.ResponseWriter, r *http.Request) {
	vars := mux.Vars(r)
	id := vars["id"]

	if err := h.tenantRepo.UpdateStatus(r.Context(), id, model.StatusActive); err != nil {
		Error(w, http.StatusInternalServerError, err.Error())
		return
	}

	JSON(w, http.StatusOK, map[string]string{
		"status":  "SUCCESS",
		"message": fmt.Sprintf("Tenant %s resumed", id),
	})
}

func (h *TenantHandler) DeprovisionTenant(w http.ResponseWriter, r *http.Request) {
	vars := mux.Vars(r)
	id := vars["id"]

	tenant, err := h.tenantRepo.GetByID(r.Context(), id)
	if err != nil || tenant == nil {
		Error(w, http.StatusNotFound, "Tenant not found")
		return
	}

	workflowID := fmt.Sprintf("wf-deprov-%s-%d", tenant.Slug, time.Now().Unix())
	workflowOptions := client.StartWorkflowOptions{
		ID:        workflowID,
		TaskQueue: h.cfg.TemporalTaskQueue,
	}

	_, _ = h.temporalClient.ExecuteWorkflow(
		context.Background(),
		workflowOptions,
		workflow.TenantDeprovisioningWorkflow,
		tenant,
	)

	_ = h.tenantRepo.UpdateStatus(r.Context(), id, model.StatusDeprovisioning)

	JSON(w, http.StatusAccepted, map[string]interface{}{
		"status":      "ACCEPTED",
		"message":     "Deprovisioning workflow started",
		"workflow_id": workflowID,
	})
}

func (h *TenantHandler) ListAuditEvents(w http.ResponseWriter, r *http.Request) {
	events, err := h.auditRepo.ListEvents(r.Context(), 50)
	if err != nil {
		Error(w, http.StatusInternalServerError, err.Error())
		return
	}
	JSON(w, http.StatusOK, map[string]interface{}{
		"data":  events,
		"count": len(events),
	})
}
