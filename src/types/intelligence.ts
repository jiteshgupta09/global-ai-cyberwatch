export type AttackCategory =
  | 'AI-Enabled Attack'
  | 'Attack Targeting AI System'
  | 'General Cyberattack';

export type AiInvolvementStatus = 'Confirmed' | 'Reported' | 'Suspected' | 'Unverified';

export type Severity = 'critical' | 'high' | 'medium' | 'low';

export type FinancialLossClassification =
  | 'confirmed_direct_loss'
  | 'estimated_loss'
  | 'ransom_demand'
  | 'potential_exposure'
  | 'undisclosed';

export type QualificationStatus = 'qualified_major' | 'watchlist_unverified';

export type SourceType =
  | 'official_disclosure'
  | 'government_advisory'
  | 'regulatory_filing'
  | 'news_publication'
  | 'research_blog';

export type PageId =
  | 'overview'
  | 'map'
  | 'industries'
  | 'victims'
  | 'financial'
  | 'radar'
  | 'news'
  | 'methodology';

export interface SourceArticle {
  publisher: string;
  headline: string;
  published_at: string | null;
  url: string;
  source_type: SourceType | string;
  establishes: string;
  is_verified_link?: boolean;
  discovery_channel?: string;
}

export interface IncidentRecord {
  incident_id: string;
  company_name: string;
  company_website: string | null;
  country: string | null;
  country_code: string | null;
  city: string | null;
  attacker_location?: string | null;
  industry: string;
  attack_type: string;
  attack_category: AttackCategory;
  incident_description: string;
  ai_involvement_status: AiInvolvementStatus;
  ai_involvement_evidence: string;
  severity: Severity;
  incident_date: string | null;
  publication_date: string;
  financial_loss: number | null;
  financial_currency: string | null;
  financial_loss_usd: number | null;
  financial_loss_classification: FinancialLossClassification;
  exchange_rate_date?: string | null;
  operational_impact?: string | null;
  incident_status: string;
  qualification_status: QualificationStatus;
  confidence_level: 'high' | 'medium' | 'low';
  primary_source: SourceArticle;
  corroborating_sources: SourceArticle[];
  original_article_urls: string[];
  source_publication_names: string[];
  last_verified_at: string | null;
}

export interface IncidentsDataset {
  schema_version: string;
  updated_at: string | null;
  description?: string;
  incidents: IncidentRecord[];
  watchlist: IncidentRecord[];
}

export interface GdeltQueryConfig {
  id: string;
  label: string;
  query: string;
}

export interface RssFeedConfig {
  id: string;
  name: string;
  url: string | null;
  category: 'authoritative' | 'cybersecurity' | 'general_news';
  source_type: string;
  credibility_score: number;
  enabled: boolean;
  notes: string;
}

export interface SourcesDataset {
  schema_version: string;
  updated_at: string;
  description?: string;
  gdelt: {
    enabled: boolean;
    endpoint: string;
    mode: string;
    format: string;
    default_timespan: string;
    max_records_per_query: number;
    min_request_interval_seconds: number;
    queries: GdeltQueryConfig[];
  };
  rss_feeds: RssFeedConfig[];
}

export interface CountryReference {
  code: string;
  name: string;
  lat: number;
  lng: number;
  region: string;
  aliases: string[];
}

export interface CountriesDataset {
  schema_version: string;
  note?: string;
  countries: CountryReference[];
}

export interface IndustryReference {
  id: string;
  name: string;
  short_name: string;
  keywords: string[];
}

export interface IndustriesDataset {
  schema_version: string;
  industries: IndustryReference[];
}

export interface SourceHealthEntry {
  name: string;
  status: 'ok' | 'error';
  items_fetched: number;
  last_checked_at: string;
  error: string | null;
}

export interface PipelineRunLog {
  timestamp: string;
  status: 'success' | 'partial' | 'failed';
  articles_scanned: number;
  new_incidents: number;
  new_watchlist: number;
  duplicates_skipped: number;
  sources_succeeded: number;
  sources_failed: number;
  dataset_changed: boolean;
}

export interface MetadataDataset {
  schema_version: string;
  pipeline_status: 'awaiting_first_run' | 'operational' | 'degraded';
  last_successful_ingestion: string | null;
  last_successful_publication: string | null;
  last_run_at: string | null;
  last_run_status: 'never_run' | 'success' | 'partial' | 'failed';
  new_incidents_last_run: number;
  new_watchlist_last_run: number;
  articles_scanned_last_run: number;
  duplicates_skipped_last_run: number;
  sources_checked: number;
  sources_succeeded: number;
  sources_failed: number;
  gdelt_status: string;
  rss_status: string;
  expected_interval_minutes: number;
  exchange_rate_date: string;
  exchange_rates_note?: string;
  exchange_rates_to_usd: Record<string, number>;
  source_health: Record<string, SourceHealthEntry>;
  recent_runs: PipelineRunLog[];
}

export type FreshnessLabel = 'LIVE' | 'DELAYED' | 'STALE' | 'AWAITING UPDATE';

export interface CyberWatchBundle {
  incidents: IncidentsDataset;
  sources: SourcesDataset;
  countries: CountriesDataset;
  industries: IndustriesDataset;
  metadata: MetadataDataset;
  fetchedAt: Date;
}
