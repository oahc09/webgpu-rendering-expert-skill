# Timing is not fungible
A host clock bracketing submit measures the call on the content timeline. A host clock bracketing onSubmittedWorkDone includes queue wait and delivery of the Promise result. Neither is pass GPU time. If timestamp-query is unavailable, report GPU time as NOT_RUN. Do not convert CPU measures into a substitute GPU duration.
