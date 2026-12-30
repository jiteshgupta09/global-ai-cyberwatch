import type {MetadataDataset} from '../types/intelligence';
import {computeFreshnessStatus, formatDateTimeUtc} from '../utils/formatters';

interface DataFreshnessBannerProps {
  metadata: MetadataDataset;
  monitoredSourceCount: number;
}

export function DataFreshnessBanner({
  metadata,
  monitoredSourceCount,
}: DataFreshnessBannerProps) {
  const status = computeFreshnessStatus(metadata);

  return (
    <div className="bg-[#0E1726] border border-[#26364B] rounded px-4 py-2.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[12.5px]">
      <div className="flex items-center gap-2 font-semibold">
        <span className={`inline-block h-2 w-2 rounded-full ${status.dotClass}`} aria-hidden="true" />
        <span className={status.colorClass}>{status.label}</span>
      </div>

      <span className="text-[#26364B] hidden sm:inline" aria-hidden="true">
        |
      </span>

      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[#AAB9CC] tabular-nums">
        <span>
          Last updated:{' '}
          <strong className="font-semibold text-[#F3F6FA]">
            {formatDateTimeUtc(metadata.last_successful_ingestion)}
          </strong>
        </span>
        <span aria-hidden="true" className="text-[#26364B]">
          ·
        </span>
        <span>
          New in latest check:{' '}
          <strong className="font-semibold text-[#F3F6FA]">
            {metadata.new_incidents_last_run}
          </strong>
        </span>
        <span aria-hidden="true" className="text-[#26364B]">
          ·
        </span>
        <span>
          Active news sources:{' '}
          <strong className="font-semibold text-[#F3F6FA]">{monitoredSourceCount}</strong>
        </span>
      </div>
    </div>
  );
}
