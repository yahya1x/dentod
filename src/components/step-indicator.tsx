import { Check } from 'lucide-react'
import { cn } from '@/lib/utils'

interface Step {
  label: string
}

interface StepIndicatorProps {
  steps: Step[]
  currentStep: number
  className?: string
}

export function StepIndicator({ steps, currentStep, className }: StepIndicatorProps) {
  return (
    <div className={cn('flex items-start w-full', className)}>
      {steps.map((step, index) => {
        const isCompleted = index < currentStep
        const isCurrent = index === currentStep
        const isPending = index > currentStep

        return (
          <div
            key={index}
            className={cn('flex flex-col items-center', index < steps.length - 1 ? 'flex-1' : '')}
          >
            <div className="flex items-center w-full">
              {/* Circle */}
              <div
                className={cn(
                  'flex-shrink-0 flex items-center justify-center w-8 h-8 rounded-full border-2 transition-all duration-200',
                  isCompleted && 'bg-indigo-600 border-indigo-600 text-white',
                  isCurrent && 'bg-white border-indigo-600 text-indigo-600',
                  isPending && 'bg-white border-gray-300 text-gray-400'
                )}
              >
                {isCompleted ? (
                  <Check className="w-4 h-4" />
                ) : (
                  <span className="text-xs font-semibold">{index + 1}</span>
                )}
              </div>
              {/* Connector line */}
              {index < steps.length - 1 && (
                <div
                  className={cn(
                    'flex-1 h-0.5 mx-2 transition-all duration-200',
                    isCompleted ? 'bg-indigo-600' : 'bg-gray-200'
                  )}
                />
              )}
            </div>
            {/* Label */}
            <span
              className={cn(
                'mt-2 text-xs font-medium text-center',
                isCompleted && 'text-indigo-600',
                isCurrent && 'text-indigo-600',
                isPending && 'text-gray-400'
              )}
            >
              {step.label}
            </span>
          </div>
        )
      })}
    </div>
  )
}
