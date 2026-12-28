interface ChallengeSkeletonProps {
    embedded?: boolean;
}

export function ChallengeSkeleton({ embedded = false }: ChallengeSkeletonProps) {
    return (
        <div
            className={
                embedded
                    ? 'h-full flex flex-col overflow-hidden animate-pulse motion-reduce:animate-none bg-workspace-background'
                    : 'workspace-shell h-[calc(100dvh-4.5625rem)] flex flex-col overflow-hidden animate-pulse motion-reduce:animate-none bg-background'
            }
        >
            {/* Skeleton for Panel Group layout - mimic 40/60 split */}
            <div className="flex-1 flex w-full">
                {/* Left Panel: Instructions (approx 40%) */}
                <div
                    className={
                        embedded
                            ? 'w-[40%] bg-workspace-panel/50 border-r border-workspace-border/40 p-6 space-y-4 flex flex-col'
                            : 'w-[40%] bg-muted/5 border-r border-border/40 p-6 space-y-4 flex flex-col'
                    }
                >
                    <div
                        className={
                            embedded
                                ? 'flex gap-2 mb-4 border-b border-workspace-border/40 pb-2'
                                : 'flex gap-2 mb-4 border-b border-border/40 pb-2'
                        }
                    >
                        <div className={embedded ? 'h-8 w-24 bg-workspace-elevated/70 rounded-md' : 'h-8 w-24 bg-muted/20 rounded-md'} />
                        <div className={embedded ? 'h-8 w-24 bg-workspace-elevated/40 rounded-md' : 'h-8 w-24 bg-muted/10 rounded-md'} />
                    </div>
                    <div className={embedded ? 'h-8 w-3/4 bg-workspace-elevated/70 rounded-md' : 'h-8 w-3/4 bg-muted/20 rounded-md'} />
                    <div className="space-y-3 pt-4">
                        <div className={embedded ? 'h-4 w-full bg-workspace-elevated/70 rounded-md' : 'h-4 w-full bg-muted/20 rounded-md'} />
                        <div className={embedded ? 'h-4 w-[90%] bg-workspace-elevated/70 rounded-md' : 'h-4 w-[90%] bg-muted/20 rounded-md'} />
                        <div className={embedded ? 'h-4 w-[95%] bg-workspace-elevated/70 rounded-md' : 'h-4 w-[95%] bg-muted/20 rounded-md'} />
                        <div className={embedded ? 'h-4 w-[80%] bg-workspace-elevated/70 rounded-md' : 'h-4 w-[80%] bg-muted/20 rounded-md'} />
                    </div>
                    <div className="flex-1" />
                </div>

                {/* Handle */}
                <div className={embedded ? 'w-[1px] bg-workspace-border/40' : 'w-[1px] bg-border/40'} />

                {/* Right Panel: Editor (approx 60%) */}
                <div
                    className={
                        embedded
                            ? 'flex-1 flex flex-col min-w-0 bg-workspace-background'
                            : 'flex-1 flex flex-col min-w-0 bg-background'
                    }
                >
                    {/* Editor Header */}
                    <div
                        className={
                            embedded
                                ? 'h-10 border-b border-workspace-border/40 bg-workspace-panel/50 flex items-center justify-between px-4'
                                : 'h-10 border-b border-border/40 bg-muted/5 flex items-center justify-between px-4'
                        }
                    >
                        <div className={embedded ? 'h-4 w-20 bg-workspace-elevated/70 rounded-md' : 'h-4 w-20 bg-muted/20 rounded-md'} />
                        <div className={embedded ? 'h-6 w-6 bg-workspace-elevated/70 rounded-md' : 'h-6 w-6 bg-muted/20 rounded-md'} />
                    </div>
                    {/* Editor Content */}
                    <div className="flex-1 p-4 space-y-2">
                        <div className={embedded ? 'h-4 w-1/3 bg-workspace-elevated/70 rounded-md' : 'h-4 w-1/3 bg-muted/20 rounded-md'} />
                        <div className={embedded ? 'h-4 w-1/2 bg-workspace-elevated/70 rounded-md ml-4' : 'h-4 w-1/2 bg-muted/20 rounded-md ml-4'} />
                        <div className={embedded ? 'h-4 w-1/4 bg-workspace-elevated/70 rounded-md ml-8' : 'h-4 w-1/4 bg-muted/20 rounded-md ml-8'} />
                        <div className={embedded ? 'h-4 w-1/3 bg-workspace-elevated/70 rounded-md ml-4' : 'h-4 w-1/3 bg-muted/20 rounded-md ml-4'} />
                        <div className={embedded ? 'h-4 w-1/5 bg-workspace-elevated/70 rounded-md' : 'h-4 w-1/5 bg-muted/20 rounded-md'} />
                    </div>

                    {/* Results Area */}
                    <div
                        className={
                            embedded
                                ? 'h-[30%] border-t border-workspace-border/40 p-4 space-y-2'
                                : 'h-[30%] border-t border-border/40 p-4 space-y-2'
                        }
                    >
                        <div className={embedded ? 'h-5 w-24 bg-workspace-elevated/70 rounded-md mb-2' : 'h-5 w-24 bg-muted/20 rounded-md mb-2'} />
                        <div className={embedded ? 'h-full w-full bg-workspace-elevated/40 rounded-md' : 'h-full w-full bg-muted/10 rounded-md'} />
                    </div>
                </div>
            </div>
        </div>
    );
}
