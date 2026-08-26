package model

import "time"

type TenantTier string

const (
	TierFree       TenantTier = "free"
	TierStarter    TenantTier = "starter"
	TierPro        TenantTier = "pro"
	TierEnterprise TenantTier = "enterprise"
)

type TenantStatus string

const (
	StatusPending        TenantStatus = "pending"
	StatusProvisioning   TenantStatus = "provisioning"
	StatusActive         TenantStatus = "active"
	StatusSuspending     TenantStatus = "suspending"
	StatusSuspended      TenantStatus = "suspended"
	StatusDeprovisioning TenantStatus = "deprovisioning"
	StatusDeprovisioned  TenantStatus = "deprovisioned"
	StatusFailed         TenantStatus = "failed"
)

type Tenant struct {
	ID                string            `json:"id"`
	Name              string            `json:"name"`
	Slug              string            `json:"slug"`
	Tier              TenantTier        `json:"tier"`
	Status            TenantStatus      `json:"status"`
	Provider          string            `json:"provider"`
	Region            string            `json:"region"`
	DbHost            string            `json:"db_host"`
	DbName            string            `json:"db_name"`
	DbIsolation       string            `json:"db_isolation"`
	AppURL            string            `json:"app_url"`
	CustomDomain      string            `json:"custom_domain,omitempty"`
	ContainerReplicas int               `json:"container_replicas"`
	CPULimit          string            `json:"cpu_limit"`
	MemoryLimit       string            `json:"memory_limit"`
	EnvVars           map[string]string `json:"env_vars,omitempty"`
	CreatedAt         time.Time         `json:"created_at"`
	UpdatedAt         time.Time         `json:"updated_at"`
}

type CreateTenantRequest struct {
	Name         string            `json:"name"`
	Slug         string            `json:"slug"`
	Tier         TenantTier        `json:"tier"`
	Provider     string            `json:"provider"`
	Region       string            `json:"region"`
	DbIsolation  string            `json:"db_isolation"`
	CustomDomain string            `json:"custom_domain,omitempty"`
	EnvVars      map[string]string `json:"env_vars,omitempty"`
}

type NetworkAllocationOutput struct {
	NetworkID   string `json:"network_id"`
	NetworkName string `json:"network_name"`
	SubnetCIDR  string `json:"subnet_cidr"`
}

type DatabaseProvisionOutput struct {
	Host         string `json:"host"`
	DatabaseName string `json:"database_name"`
	Isolation    string `json:"isolation"`
}

type ServiceDeployOutput struct {
	ContainerIDs  []string `json:"container_ids"`
	ReplicasCount int      `json:"replicas_count"`
}

type RoutingOutput struct {
	AppURL string `json:"app_url"`
}
