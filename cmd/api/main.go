package main

import (
	"context"
	"fmt"
	"log/slog"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"

	"github.com/brndrydv/tenantflow/internal/config"
	"github.com/brndrydv/tenantflow/internal/database"
	"github.com/brndrydv/tenantflow/internal/handler"
	"github.com/brndrydv/tenantflow/internal/logger"
	"github.com/brndrydv/tenantflow/internal/middleware"
	"github.com/brndrydv/tenantflow/internal/repository"
	"github.com/brndrydv/tenantflow/internal/router"
	"github.com/brndrydv/tenantflow/internal/temporal"
)

func main() {
	// Initialize Go slog structured logger
	log := logger.New()
	slog.SetDefault(log)
	log.Info("Starting TenantFlow API Server (Go 1.22)...")

	// Load configuration
	cfg, err := config.Load()
	if err != nil {
		log.Error("Failed to load configuration", "error", err)
		os.Exit(1)
	}

	// Initialize Database Pool
	db, err := database.New(cfg.DatabaseURL)
	if err != nil {
		log.Error("Failed to connect to PostgreSQL", "error", err)
		os.Exit(1)
	}
	defer db.Close()

	// Initialize Temporal Go Client
	temporalClient, err := temporal.NewClient(cfg.TemporalHostPort, cfg.TemporalNamespace)
	if err != nil {
		log.Error("Failed to create Temporal client", "error", err)
		os.Exit(1)
	}
	defer temporalClient.Close()

	// Repositories
	tenantRepo := repository.NewTenantRepository(db)
	auditRepo := repository.NewAuditRepository(db)

	// Handlers
	tenantHandler := handler.NewTenantHandler(tenantRepo, auditRepo, temporalClient, cfg)
	statusHandler := handler.NewStatusHandler(db, temporalClient)

	// Router & Middleware
	r := router.New()
	r.Use(middleware.RequestLogger(log))
	r.Use(middleware.Recoverer(log))
	r.Use(middleware.CORS())

	// API Routes
	v1 := r.PathPrefix("/api/v1").Subrouter()
	v1.HandleFunc("/status", statusHandler.GetStatus).Methods(http.MethodGet)
	v1.HandleFunc("/tenants", tenantHandler.ListTenants).Methods(http.MethodGet)
	v1.HandleFunc("/tenants", tenantHandler.CreateTenant).Methods(http.MethodPost)
	v1.HandleFunc("/tenants/{id}", tenantHandler.GetTenant).Methods(http.MethodGet)
	v1.HandleFunc("/tenants/{id}/suspend", tenantHandler.SuspendTenant).Methods(http.MethodPost)
	v1.HandleFunc("/tenants/{id}/resume", tenantHandler.ResumeTenant).Methods(http.MethodPost)
	v1.HandleFunc("/tenants/{id}", tenantHandler.DeprovisionTenant).Methods(http.MethodDelete)
	v1.HandleFunc("/audit-events", tenantHandler.ListAuditEvents).Methods(http.MethodGet)

	srv := &http.Server{
		Addr:         fmt.Sprintf(":%d", cfg.Port),
		Handler:      r,
		ReadTimeout:  15 * time.Second,
		WriteTimeout: 15 * time.Second,
		IdleTimeout:  60 * time.Second,
	}

	go func() {
		log.Info("Server listening for requests", "addr", srv.Addr, "port", cfg.Port)
		if err := srv.ListenAndServe(); err != nil && err != http.ErrServerClosed {
			log.Error("HTTP server failed", "error", err)
		}
	}()

	// Graceful shutdown
	quit := make(chan os.Signal, 1)
	signal.Notify(quit, os.Interrupt, syscall.SIGTERM)
	<-quit

	log.Info("Gracefully shutting down server...")
	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()

	if err := srv.Shutdown(ctx); err != nil {
		log.Error("Server shutdown forced", "error", err)
	}
	log.Info("Server shutdown complete.")
}
