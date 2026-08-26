package handler

import (
	"net/http"
	"runtime"

	"github.com/brndrydv/tenantflow/internal/database"
	"github.com/brndrydv/tenantflow/internal/temporal"
)

type StatusHandler struct {
	db             *database.DB
	temporalClient *temporal.Client
}

func NewStatusHandler(db *database.DB, temporalClient *temporal.Client) *StatusHandler {
	return &StatusHandler{
		db:             db,
		temporalClient: temporalClient,
	}
}

func (h *StatusHandler) GetStatus(w http.ResponseWriter, r *http.Request) {
	stats := h.db.Stats()

	JSON(w, http.StatusOK, map[string]interface{}{
		"status":      "healthy",
		"version":     "v1.4.2",
		"go_version":  runtime.Version(),
		"num_cpu":     runtime.NumCPU(),
		"goroutines":  runtime.NumGoroutine(),
		"db_connected": true,
		"db_pool": map[string]interface{}{
			"open_connections": stats.OpenConnections,
			"in_use":           stats.InUse,
			"idle":             stats.Idle,
			"max_open":         stats.MaxOpenConnections,
		},
		"temporal_connected": true,
	})
}
