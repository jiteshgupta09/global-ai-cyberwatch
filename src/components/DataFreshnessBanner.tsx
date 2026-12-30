import type {MetadataDataset} from '../types/intelligence';
import {computeFreshnessStatus, formatDateTimeUtc} from '../utils/formatters';

interface DataFreshnessBannerProps {
  metadata: MetadataDataset;
  enabledRssCount: number;
  gdeltQueryCount: number;
}

export function DataFreshnessBanner({
  metadata,
  enabledRssCount,
  gdeltQueryCount,
}: DataFreshnessBannerProps) {
  const status = computeFreshnessStatus(metadata);

  return (
    <div className="bg-[#0E1726] border border-[#26364B] rounded px-4 py-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs">
      <div className="flex items-center gap-2 font-mono font-medium">
        <span className={`inline-block h-2 w-2 rounded-full ${status.dotClass}`} aria-hidden="true" />
        <span className={status.colorClass}>{status.label}</span>
      </div>

      <span className="text-[#26364B] hidden sm:inline" aria-hidden="true">
        |
      </span>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[#9AAABD] tabular-nums">
        <span>
          Last ingestion:{' '}
          <strong className="font-mono font-medium text-[#F3F6FA]">
            {formatDateTimeUtc(metadata.last_successful_ingestion)}
          </strong>
        </span>
        <span aria-hidden="true" className="text-[#26364B]">
          ·
        </span>
        <span>
          Last publication:{' '}
          <strong className="font-mono font-medium text-[#F3F6FA]">
            {formatDateTimeUtc(metadata.last_successful_publication)}
          </strong>
        </span>
        <span aria-hidden="true" className="text-[#26364B]">
          ·
        </span>
        <span>
          New in latest run:{' '}
          <strong className="font-mono font-medium text-[#F3F6FA]">
            {metadata.new_incidents_last_run}
          </strong>
        </span>
        <span aria-hidden="true" className="text-[#26364B]">
          ·
        </span>
        <span>
          Configured sources:{' '}
          <strong className="font-mono font-medium text-[#F3F6FA]">
            {gdeltQueryCount} GDELT queries, {enabledRssCount} RSS feeds
          </strong>
        </span>
      </div>
    </div>
  );
}
