package workflow

import (
	"go.temporal.io/sdk/workflow"
)

type CompensationFunc func(ctx workflow.Context) error

type Saga struct {
	compensations []CompensationFunc
}

func NewSaga() *Saga {
	return &Saga{
		compensations: make([]CompensationFunc, 0),
	}
}

func (s *Saga) AddCompensation(comp CompensationFunc) {
	s.compensations = append(s.compensations, comp)
}

func (s *Saga) Compensate(ctx workflow.Context) {
	// Execute in LIFO reverse order
	for i := len(s.compensations) - 1; i >= 0; i-- {
		_ = s.compensations[i](ctx)
	}
}
