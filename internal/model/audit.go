package model

import "time"

type AuditSeverity string

const (
	SeverityInfo    AuditSeverity = "info"
	SeveritySuccess AuditSeverity = "success"
	SeverityWarn    AuditSeverity = "warn"
	SeverityError   AuditSeverity = "error"
)

type AuditEvent struct {
	ID         string                 `json:"id"`
	TenantID   string                 `json:"tenant_id"`
	TenantName string                 `json:"tenant_name"`
	EventType  string                 `json:"event_type"`
	Actor      string                 `json:"actor"`
	Severity   AuditSeverity          `json:"severity"`
	Details    map[string]interface{} `json:"details"`
	Timestamp  time.Time              `json:"timestamp"`
}
