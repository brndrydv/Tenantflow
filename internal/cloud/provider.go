package cloud

import (
	"context"

	"github.com/brndrydv/tenantflow/internal/model"
)

type Provider interface {
	AllocateNetwork(ctx context.Context, tenant *model.Tenant) (*model.NetworkAllocationOutput, error)
	ReleaseNetwork(ctx context.Context, networkID string) error
	CreateDatabase(ctx context.Context, tenant *model.Tenant) (*model.DatabaseProvisionOutput, error)
	DropDatabase(ctx context.Context, dbName string) error
	DeployServices(ctx context.Context, tenant *model.Tenant, netAlloc *model.NetworkAllocationOutput) (*model.ServiceDeployOutput, error)
	TerminateContainers(ctx context.Context, containerIDs []string) error
	ConfigureRouting(ctx context.Context, tenant *model.Tenant) (*model.RoutingOutput, error)
	HealthCheck(ctx context.Context, appURL string) error
}
