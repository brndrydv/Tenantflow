package config

import (
	"fmt"
	"os"
	"strconv"
)

type Config struct {
	Port              int
	DatabaseURL       string
	TemporalHostPort  string
	TemporalNamespace string
	TemporalTaskQueue string
	DockerHost        string
	LogLevel          string
	Environment       string
}

func Load() (*Config, error) {
	portStr := getEnv("PORT", "8080")
	port, err := strconv.Atoi(portStr)
	if err != nil {
		return nil, fmt.Errorf("invalid PORT value: %w", err)
	}

	return &Config{
		Port:              port,
		DatabaseURL:       getEnv("DATABASE_URL", "postgres://postgres:postgres@localhost:5432/tenantflow_db?sslmode=disable"),
		TemporalHostPort:  getEnv("TEMPORAL_HOST_PORT", "localhost:7233"),
		TemporalNamespace: getEnv("TEMPORAL_NAMESPACE", "default"),
		TemporalTaskQueue: getEnv("TEMPORAL_TASK_QUEUE", "tenantflow-task-queue"),
		DockerHost:        getEnv("DOCKER_HOST", "unix:///var/run/docker.sock"),
		LogLevel:          getEnv("LOG_LEVEL", "info"),
		Environment:       getEnv("ENV", "development"),
	}, nil
}

func getEnv(key, fallback string) string {
	if val := os.Getenv(key); val != "" {
		return val
	}
	return fallback
}
