package main

import (
	"bytes"
	"encoding/json"
	"flag"
	"fmt"
	"io"
	"net/http"
	"os"
	"text/tabwriter"
	"time"

	"github.com/brndrydv/tenantflow/internal/model"
)

func main() {
	if len(os.Args) < 2 {
		printUsage()
		os.Exit(1)
	}

	apiURL := getEnv("TENANTFLOW_API_URL", "http://localhost:8080")

	command := os.Args[1]
	switch command {
	case "list":
		handleList(apiURL)
	case "provision":
		handleProvision(apiURL, os.Args[2:])
	case "status":
		handleStatus(apiURL, os.Args[2:])
	case "suspend":
		handleSuspend(apiURL, os.Args[2:])
	case "deprovision":
		handleDeprovision(apiURL, os.Args[2:])
	case "health":
		handleHealth(apiURL)
	default:
		fmt.Printf("Unknown command: %s\n", command)
		printUsage()
		os.Exit(1)
	}
}

func printUsage() {
	fmt.Println("TenantFlow Go CLI Tool (tenantctl)")
	fmt.Println("Usage: tenantctl <command> [options]")
	fmt.Println("\nCommands:")
	fmt.Println("  list                    List all active and pending tenants")
	fmt.Println("  provision               Provision a new tenant using Temporal Saga")
	fmt.Println("  status <tenant_id>      Check tenant provisioning details")
	fmt.Println("  suspend <tenant_id>     Suspend tenant workloads")
	fmt.Println("  deprovision <tenant_id> Run deprovisioning workflow with DB snapshot")
	fmt.Println("  health                  Check API server and DB cluster health")
}

func handleList(apiURL string) {
	resp, err := http.Get(apiURL + "/api/v1/tenants")
	if err != nil {
		fmt.Printf("Error: %v\n", err)
		return
	}
	defer resp.Body.Close()

	var result struct {
		Data []model.Tenant `json:"data"`
	}
	if err := json.NewDecoder(resp.Body).Decode(&result); err != nil {
		fmt.Printf("Decode error: %v\n", err)
		return
	}

	w := tabwriter.NewWriter(os.Stdout, 0, 0, 3, ' ', 0)
	fmt.Fprintln(w, "ID\tNAME\tSLUG\tTIER\tSTATUS\tREGION\tAPP URL")
	for _, t := range result.Data {
		fmt.Fprintf(w, "%s\t%s\t%s\t%s\t%s\t%s\t%s\n",
			t.ID, t.Name, t.Slug, t.Tier, t.Status, t.Region, t.AppURL)
	}
	w.Flush()
}

func handleProvision(apiURL string, args []string) {
	fs := flag.NewFlagSet("provision", flag.ExitOnError)
	name := fs.String("name", "", "Tenant Name (e.g. Acme Corp)")
	slug := fs.String("slug", "", "Tenant Slug (e.g. acme)")
	tier := fs.String("tier", "standard", "Pricing tier: free, standard, pro, enterprise")
	region := fs.String("region", "us-east-1", "Cloud region")
	dbIso := fs.String("db-iso", "schema", "DB Isolation: shared, schema, dedicated")
	_ = fs.Parse(args)

	if *name == "" || *slug == "" {
		fmt.Println("Error: --name and --slug are required.")
		fs.Usage()
		return
	}

	reqBody := model.CreateTenantRequest{
		Name:        *name,
		Slug:        *slug,
		Tier:        model.TenantTier(*tier),
		Provider:    model.ProviderDocker,
		Region:      *region,
		DbIsolation: model.DbIsolation(*dbIso),
	}

	bodyBytes, _ := json.Marshal(reqBody)
	resp, err := http.Post(apiURL+"/api/v1/tenants", "application/json", bytes.NewReader(bodyBytes))
	if err != nil {
		fmt.Printf("Request failed: %v\n", err)
		return
	}
	defer resp.Body.Close()

	body, _ := io.ReadAll(resp.Body)
	fmt.Println("Response:")
	fmt.Println(string(body))
}

func handleStatus(apiURL string, args []string) {
	if len(args) < 1 {
		fmt.Println("Usage: tenantctl status <tenant_id>")
		return
	}
	tenantID := args[0]
	resp, err := http.Get(fmt.Sprintf("%s/api/v1/tenants/%s", apiURL, tenantID))
	if err != nil {
		fmt.Printf("Error: %v\n", err)
		return
	}
	defer resp.Body.Close()

	body, _ := io.ReadAll(resp.Body)
	fmt.Println(string(body))
}

func handleSuspend(apiURL string, args []string) {
	if len(args) < 1 {
		fmt.Println("Usage: tenantctl suspend <tenant_id>")
		return
	}
	tenantID := args[0]
	req, _ := http.NewRequest("PUT", fmt.Sprintf("%s/api/v1/tenants/%s/suspend", apiURL, tenantID), nil)
	client := &http.Client{Timeout: 10 * time.Second}
	resp, err := client.Do(req)
	if err != nil {
		fmt.Printf("Error: %v\n", err)
		return
	}
	defer resp.Body.Close()
	fmt.Printf("Tenant %s suspend request submitted.\n", tenantID)
}

func handleDeprovision(apiURL string, args []string) {
	if len(args) < 1 {
		fmt.Println("Usage: tenantctl deprovision <tenant_id>")
		return
	}
	tenantID := args[0]
	req, _ := http.NewRequest("DELETE", fmt.Sprintf("%s/api/v1/tenants/%s", apiURL, tenantID), nil)
	client := &http.Client{Timeout: 10 * time.Second}
	resp, err := client.Do(req)
	if err != nil {
		fmt.Printf("Error: %v\n", err)
		return
	}
	defer resp.Body.Close()
	fmt.Printf("Tenant %s deprovisioning workflow started.\n", tenantID)
}

func handleHealth(apiURL string) {
	resp, err := http.Get(apiURL + "/api/v1/health")
	if err != nil {
		fmt.Printf("Error: %v\n", err)
		return
	}
	defer resp.Body.Close()
	body, _ := io.ReadAll(resp.Body)
	fmt.Println(string(body))
}

func getEnv(key, fallback string) string {
	if val := os.Getenv(key); val != "" {
		return val
	}
	return fallback
}
