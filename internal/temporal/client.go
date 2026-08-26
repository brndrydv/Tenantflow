package temporal

import (
	"fmt"

	"go.temporal.io/sdk/client"
)

type Client struct {
	client.Client
}

func NewClient(hostPort, namespace string) (*Client, error) {
	c, err := client.Dial(client.Options{
		HostPort:  hostPort,
		Namespace: namespace,
	})
	if err != nil {
		return nil, fmt.Errorf("unable to create Temporal client: %w", err)
	}

	return &Client{Client: c}, nil
}
