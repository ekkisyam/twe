import { ChallengeSkeleton } from '../challenge-skeleton';

export function LoadingOverlay() {
    return (
        <div className="absolute inset-0 z-50 bg-workspace-background flex flex-col">
            <div className="flex-1 min-h-0">
                <ChallengeSkeleton embedded />
            </div>
        </div>
    );
}
