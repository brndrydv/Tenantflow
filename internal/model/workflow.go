package model

import "time"

type WorkflowStatus string

const (
	WorkflowStatusPending      WorkflowStatus = "PENDING"
	WorkflowStatusRunning      WorkflowStatus = "RUNNING"
	WorkflowStatusCompleted    WorkflowStatus = "COMPLETED"
	WorkflowStatusCompensating WorkflowStatus = "COMPENSATING"
	WorkflowStatusRolledBack   WorkflowStatus = "ROLLED_BACK"
	WorkflowStatusFailed       WorkflowStatus = "FAILED"
)

type WorkflowRecord struct {
	ID           string         `json:"id"`
	RunID        string         `json:"run_id"`
	WorkflowType string         `json:"workflow_type"`
	TenantID     string         `json:"tenant_id"`
	TenantName   string         `json:"tenant_name"`
	TaskQueue    string         `json:"task_queue"`
	Status       WorkflowStatus `json:"status"`
	StartedAt    time.Time      `json:"started_at"`
	CompletedAt  *time.Time     `json:"completed_at,omitempty"`
}
