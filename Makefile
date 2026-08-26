.PHONY: all build build-api build-worker build-ctl test run-api run-worker run-ctl docker-up docker-down clean

all: build

build: build-api build-worker build-ctl

build-api:
	@echo "Building TenantFlow API Server (Go)..."
	go build -o bin/api cmd/api/main.go

build-worker:
	@echo "Building TenantFlow Temporal Worker (Go)..."
	go build -o bin/worker cmd/worker/main.go

build-ctl:
	@echo "Building TenantFlow CLI Tool (Go)..."
	go build -o bin/tenantctl cmd/ctl/main.go

test:
	@echo "Running pure Go unit and workflow tests..."
	go test -v ./...

run-api:
	go run cmd/api/main.go

run-worker:
	go run cmd/worker/main.go

run-ctl:
	go run cmd/ctl/main.go list

docker-up:
	docker-compose up -d

docker-down:
	docker-compose down

clean:
	rm -rf bin/
