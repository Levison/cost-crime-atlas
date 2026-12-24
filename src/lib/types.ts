import type { MetricKey } from './colors'

export type { MetricKey }

export interface RegionMetrics {
  id: string
  name: string
  level: 'country' | 'province'
  iso2?: string
  iso3166_2?: string
  countryId?: string
  hasProvinces?: boolean
  costOfLiving?: number
  rent?: number
  restaurant?: number
  vacationCost?: number
  purchasingPower?: number
  violentCrime?: number
  violentCrimeUnit?: string
  violentCrimeYear?: number
  violentCrimeNote?: string
  violentCrimeSource?: string
  politicalTerror?: number
  politicalTerrorYear?: number
  politicalTerrorNote?: string
  politicalTerrorSource?: string
  colSource?: string
  vacationSource?: string
}

export interface MetaFile {
  title: string
  updated: string
  metrics: Record<
    MetricKey,
    {
      label: string
      unit: string
      higherMeans: string
      description: string
    }
  >
  coverage: {
    countries: number
    provinces: number
    provinceCountries: string[]
  }
}
