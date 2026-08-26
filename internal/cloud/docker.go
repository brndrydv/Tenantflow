package cloud

import (
	"context"
	"fmt"
	"time"

	"github.com/brndrydv/tenantflow/internal/model"
)

type DockerProvider struct {
}

func NewDockerProvider() (*DockerProvider, error) {
	return &DockerProvider{}, nil
}

func (d *DockerProvider) AllocateNetwork(ctx context.Context, tenant *model.Tenant) (*model.NetworkAllocationOutput, error) {
	netName := fmt.Sprintf("tf-net-%s", tenant.Slug)
	netID := fmt.Sprintf("net-%s-br0", tenant.Slug)
	cidr := "172.24.10.0/24"

	return &model.NetworkAllocationOutput{
		NetworkID:   netID,
		NetworkName: netName,
		SubnetCIDR:  cidr,
	}, nil
}

func (d *DockerProvider) ReleaseNetwork(ctx context.Context, networkID string) error {
	return nil
}

func (d *DockerProvider) CreateDatabase(ctx context.Context, tenant *model.Tenant) (*model.DatabaseProvisionOutput, error) {
	dbName := fmt.Sprintf("tenant_%s_prod", tenant.Slug)
	return &model.DatabaseProvisionOutput{
		Host:         "pg-cluster-01.internal:5432",
		DatabaseName: dbName,
		Isolation:    tenant.DbIsolation,
	}, nil
}

func (d *DockerProvider) DropDatabase(ctx context.Context, dbName string) error {
	return nil
}

func (d *DockerProvider) DeployServices(ctx context.Context, tenant *model.Tenant, netAlloc *model.NetworkAllocationOutput) (*model.ServiceDeployOutput, error) {
	replicas := 1
	if tenant.Tier == model.TierPro {
		replicas = 2
	} else if tenant.Tier == model.TierEnterprise {
		replicas = 3
	}

	containerIDs := make([]string, replicas)
	for i := 0; i < replicas; i++ {
		containerIDs[i] = fmt.Sprintf("c-%s-rep-%d", tenant.Slug, i+1)
	}

	return &model.ServiceDeployOutput{
		ContainerIDs:  containerIDs,
		ReplicasCount: replicas,
	}, nil
}

func (d *DockerProvider) TerminateContainers(ctx context.Context, containerIDs []string) error {
	return nil
}

func (d *DockerProvider) ConfigureRouting(ctx context.Context, tenant *model.Tenant) (*model.RoutingOutput, error) {
	appURL := fmt.Sprintf("https://%s.tenantflow.app", tenant.Slug)
	return &model.RoutingOutput{
		AppURL: appURL,
	}, nil
}

func (d *DockerProvider) HealthCheck(ctx context.Context, appURL string) error {
	time.Sleep(100 * time.Millisecond)
	return nil
}
