import type { PhoneInputValue } from '@/library/components/inputs/PhoneInput.vue'

import type { AdministrationReasonCode } from './administration'
import { BaseDto, type iBase } from './base'
import { PaginatedDto, type Paginated, type SortOrder } from './pagination'
import {
  AccountStatusDto,
  CountryDto,
  GenderDto,
  RegionDto,
  TimezoneDto,
  type iCountry,
  type iGender,
  type iRegion,
  type iStatus,
  type iTimezone,
} from './reference'

export interface Image {
  url: string
  alt_text: string | null
  width: number
  height: number
  size_bytes: number
  mime_type: string
  storage_key: string
  filename: string
}

export interface Role extends iBase {
  key: string
  label: string
  description: string | null
  permissions: string[]
}

export interface Phone extends iBase {
  phone_country_id: string
  phone_calling_code: string
  phone_national_number: string
  phone_e164: string
}

export type UpdateUserPhone = Pick<
  Phone,
  'phone_country_id' | 'phone_calling_code' | 'phone_national_number' | 'phone_e164'
>

export interface Address {
  address_line_1: string
  address_line_2: string | null
  city: string
  region: iRegion
  postal_code: string
  country: string
}

export interface UserIdentity {
  email: string
}

export interface UserName {
  first: string
  last: string
  preferred: string | null
}

export interface UserPersonal {
  bio: string | null
  dob: string
  gender: iGender
}

export interface UserContact {
  phone: Phone | null
  address: Address | null
}

export interface UserRegion {
  country: iCountry
  timezone: iTimezone
}

export interface UserMedia {
  avatar: Image | null
}

export interface UserProfile {
  name: UserName
  personal: UserPersonal
  contact: UserContact
  region: UserRegion
  media: UserMedia
}

export interface UserMetadata {
  lastSignIn: string | null
  lastChangedEmail: string | null
  lastChangedPassword: string | null
  lastUpdatedAt: string | null
  lastChangedMfa: string | null
  mfaEnabled: boolean
  deletedAt: string | null
}

export interface Session extends iBase {
  active: boolean
  browser: string | null
  browserVersion: string | null
  device: string | null
  os: string | null
  osVersion: string | null
  ipAddress: string | null
  countryCode: string | null
  countryName: string | null
  regionCode: string | null
  regionName: string | null
  city: string | null
  locationSource: string | null
  locationResolvedAt: string | null
  userAgent: string | null
  origin: string | null
}

export interface User extends iBase {
  identity: UserIdentity
  profile: UserProfile
  metadata: UserMetadata
  roles: Role[]
  session: Session | null
  status: iStatus
}

export class UpdateUserPhoneDto implements UpdateUserPhone {
  public readonly phone_country_id: string
  public readonly phone_calling_code: string
  public readonly phone_national_number: string
  public readonly phone_e164: string

  public constructor(phone: PhoneInputValue) {
    this.phone_country_id = phone.phone_country_id
    this.phone_calling_code = phone.phone_calling_code
    this.phone_national_number = phone.phone_national_number
    this.phone_e164 = phone.phone_e164
  }
}

export class PhoneDto extends BaseDto {
  public readonly phone_country_id: string
  public readonly phone_calling_code: string
  public readonly phone_national_number: string
  public readonly phone_e164: string

  public constructor(payload: Phone) {
    super(payload)

    this.phone_country_id = payload.phone_country_id
    this.phone_calling_code = payload.phone_calling_code
    this.phone_national_number = payload.phone_national_number
    this.phone_e164 = payload.phone_e164
  }
}

export class AddressDto {
  public readonly address_line_1: string
  public readonly address_line_2: string | null
  public readonly city: string
  public readonly region: RegionDto
  public readonly postal_code: string
  public readonly country: string

  public constructor(payload: Address) {
    this.address_line_1 = payload.address_line_1
    this.address_line_2 = payload.address_line_2
    this.city = payload.city
    this.region = new RegionDto(payload.region)
    this.postal_code = payload.postal_code
    this.country = payload.country
  }
}

export class ImageDto implements Image {
  public readonly url: string
  public readonly alt_text: string | null
  public readonly width: number
  public readonly height: number
  public readonly size_bytes: number
  public readonly mime_type: string
  public readonly storage_key: string
  public readonly filename: string

  public constructor(payload: Image) {
    this.url = payload.url
    this.alt_text = payload.alt_text
    this.width = payload.width
    this.height = payload.height
    this.size_bytes = payload.size_bytes
    this.mime_type = payload.mime_type
    this.storage_key = payload.storage_key
    this.filename = payload.filename
  }
}

export class RoleDto extends BaseDto {
  public readonly key: string
  public readonly label: string
  public readonly description: string | null
  public readonly permissions: string[]

  public constructor(payload: Role) {
    super(payload)

    this.key = payload.key
    this.label = payload.label
    this.description = payload.description ?? null
    this.permissions = payload.permissions ?? []
  }
}

export class UserIdentityDto implements UserIdentity {
  public readonly email: string

  public constructor(payload: UserIdentity) {
    this.email = payload.email
  }
}

export class UserNameDto implements UserName {
  public readonly first: string
  public readonly last: string
  public readonly preferred: string | null

  public constructor(payload: UserName) {
    this.first = payload.first
    this.last = payload.last
    this.preferred = payload.preferred
  }
}

export class UserPersonalDto {
  public readonly bio: string | null
  public readonly dob: string
  public readonly gender: GenderDto

  public constructor(payload: UserPersonal) {
    this.bio = payload.bio
    this.dob = payload.dob
    this.gender = new GenderDto(payload.gender)
  }
}

export class UserContactDto {
  public readonly phone: PhoneDto | null
  public readonly address: AddressDto | null

  public constructor(payload: UserContact) {
    this.phone = payload.phone ? new PhoneDto(payload.phone) : null
    this.address = payload.address ? new AddressDto(payload.address) : null
  }
}

export class UserRegionDto {
  public readonly country: CountryDto
  public readonly timezone: TimezoneDto

  public constructor(payload: UserRegion) {
    this.country = new CountryDto(payload.country)
    this.timezone = new TimezoneDto(payload.timezone)
  }
}

export class UserMediaDto {
  public readonly avatar: ImageDto | null

  public constructor(payload: UserMedia) {
    this.avatar = payload.avatar ? new ImageDto(payload.avatar) : null
  }
}

export class UserProfileDto {
  public readonly name: UserNameDto
  public readonly personal: UserPersonalDto
  public readonly contact: UserContactDto
  public readonly region: UserRegionDto
  public readonly media: UserMediaDto

  public constructor(payload: UserProfile) {
    this.name = new UserNameDto(payload.name)
    this.personal = new UserPersonalDto(payload.personal)
    this.contact = new UserContactDto(payload.contact)
    this.region = new UserRegionDto(payload.region)
    this.media = new UserMediaDto(payload.media)
  }
}

export class UserMetadataDto {
  public readonly lastSignIn: Date | null
  public readonly lastChangedEmail: Date | null
  public readonly lastChangedPassword: Date | null
  public readonly lastChangedMfa: Date | null
  public readonly lastUpdatedAt: Date | null
  public readonly mfaEnabled: boolean
  public readonly deletedAt: Date | null

  public constructor(payload: UserMetadata) {
    this.lastSignIn = payload.lastSignIn ? new Date(payload.lastSignIn) : null
    this.lastChangedEmail = payload.lastChangedEmail ? new Date(payload.lastChangedEmail) : null
    this.lastChangedPassword = payload.lastChangedPassword
      ? new Date(payload.lastChangedPassword)
      : null
    this.lastUpdatedAt = payload.lastUpdatedAt ? new Date(payload.lastUpdatedAt) : null
    this.lastChangedMfa = payload.lastChangedMfa ? new Date(payload.lastChangedMfa) : null
    this.mfaEnabled = payload.mfaEnabled
    this.deletedAt = payload.deletedAt ? new Date(payload.deletedAt) : null
  }
}

export class SessionDto extends BaseDto {
  public readonly active: boolean
  public readonly browser: string | null
  public readonly browserVersion: string | null
  public readonly device: string | null
  public readonly os: string | null
  public readonly osVersion: string | null
  public readonly ipAddress: string | null
  public readonly countryCode: string | null
  public readonly countryName: string | null
  public readonly regionCode: string | null
  public readonly regionName: string | null
  public readonly city: string | null
  public readonly locationSource: string | null
  public readonly locationResolvedAt: Date | null
  public readonly userAgent: string | null
  public readonly origin: string | null

  public constructor(payload: Session) {
    super(payload)

    this.active = payload.active

    this.browser = payload.browser
    this.browserVersion = payload.browserVersion
    this.device = payload.device
    this.os = payload.os
    this.osVersion = payload.osVersion
    this.ipAddress = payload.ipAddress
    this.countryCode = payload.countryCode
    this.countryName = payload.countryName
    this.regionCode = payload.regionCode
    this.regionName = payload.regionName
    this.city = payload.city
    this.locationSource = payload.locationSource
    this.locationResolvedAt = payload.locationResolvedAt
      ? new Date(payload.locationResolvedAt)
      : null
    this.userAgent = payload.userAgent
    this.origin = payload.origin
  }
}

export function formatUserFullName({ first, last }: Pick<UserName, 'first' | 'last'>): string {
  return [first, last].filter(Boolean).join(' ')
}

export function formatUserInitials({ first, last }: Pick<UserName, 'first' | 'last'>): string {
  return [first, last]
    .filter(Boolean)
    .map((value) => value.charAt(0).toUpperCase())
    .join('')
}

export class UserDto extends BaseDto {
  public readonly identity: UserIdentityDto
  public readonly profile: UserProfileDto
  public readonly metadata: UserMetadataDto
  public readonly roles: RoleDto[]
  public readonly session: SessionDto | null
  public readonly status: AccountStatusDto

  public readonly raw: User

  public constructor(payload: User) {
    super(payload)

    this.raw = payload

    this.identity = new UserIdentityDto(payload.identity)
    this.profile = new UserProfileDto(payload.profile)
    this.metadata = new UserMetadataDto(payload.metadata)
    this.roles = payload.roles.map((role: Role): RoleDto => new RoleDto(role))
    this.session = payload.session ? new SessionDto(payload.session) : null
    this.status = new AccountStatusDto(payload.status)
  }

  public getFullName(): string {
    return formatUserFullName(this.profile.name)
  }

  public getInitials(): string {
    return formatUserInitials(this.profile.name)
  }

  public getPermissions(): string[] {
    return Array.from(new Set(this.roles.flatMap((role: RoleDto): string[] => role.permissions)))
  }
}

/** This revision belongs to status/role administration, not profile edits. */
export interface UserAdministration extends User {
  version: number
}

export class UserAdministrationDto extends UserDto {
  public readonly version: number

  public constructor(payload: UserAdministration) {
    super(payload)
    this.version = payload.version
  }
}

export type UserAdministrationSummary = Pick<UserAdministration, 'id' | 'createdAt' | 'version'> & {
  identity: Pick<User['identity'], 'email'>
  profile: {
    name: Pick<UserName, 'first' | 'last'>
    media: { avatar: { url: string } | null }
  }
  roles: Pick<User['roles'][number], 'key' | 'label'>[]
  status: Pick<User['status'], 'key' | 'label'>
}

export class UserAdministrationSummaryDto {
  public readonly id: string
  public readonly createdAt: Date
  public readonly version: number
  public readonly identity: UserAdministrationSummary['identity']
  public readonly profile: UserAdministrationSummary['profile']
  public readonly roles: UserAdministrationSummary['roles']
  public readonly status: UserAdministrationSummary['status']

  public constructor(payload: UserAdministrationSummary) {
    const { first, last } = payload.profile.name
    const { avatar } = payload.profile.media

    this.id = payload.id
    this.createdAt = new Date(payload.createdAt)
    this.version = payload.version
    this.identity = { email: payload.identity.email }
    this.profile = {
      name: { first, last },
      media: { avatar: avatar ? { url: avatar.url } : null },
    }
    this.roles = payload.roles.map(({ key, label }) => ({ key, label }))
    this.status = { key: payload.status.key, label: payload.status.label }
  }

  public getFullName(): string {
    return formatUserFullName(this.profile.name)
  }

  public getInitials(): string {
    return formatUserInitials(this.profile.name)
  }
}

export class UserAdministrationSummaryPageDto extends PaginatedDto<
  UserAdministrationSummaryDto,
  UserAdministrationSummary
> {
  public constructor(payload: Paginated<UserAdministrationSummary>) {
    super(payload, UserAdministrationSummaryDto)
  }
}

export interface UserAdministrationMetrics {
  users: {
    total: number
    netLast30Days: number
    netPrior30Days: number
  }
  sessions: {
    active: number
    usersWithActiveSessions: number
  }
  activity: {
    last30Days: number
    prior30Days: number
  }
  mfa: {
    enabledUsers: number
    eligibleUsers: number
  }
}

export class UserAdministrationMetricsDto implements UserAdministrationMetrics {
  public readonly users: Readonly<UserAdministrationMetrics['users']>
  public readonly sessions: Readonly<UserAdministrationMetrics['sessions']>
  public readonly activity: Readonly<UserAdministrationMetrics['activity']>
  public readonly mfa: Readonly<UserAdministrationMetrics['mfa']>

  public constructor(payload: UserAdministrationMetrics) {
    this.users = {
      total: payload.users.total,
      netLast30Days: payload.users.netLast30Days,
      netPrior30Days: payload.users.netPrior30Days,
    }
    this.sessions = {
      active: payload.sessions.active,
      usersWithActiveSessions: payload.sessions.usersWithActiveSessions,
    }
    this.activity = {
      last30Days: payload.activity.last30Days,
      prior30Days: payload.activity.prior30Days,
    }
    this.mfa = {
      enabledUsers: payload.mfa.enabledUsers,
      eligibleUsers: payload.mfa.eligibleUsers,
    }
  }

  public getUserChange(): number {
    return this.users.netLast30Days - this.users.netPrior30Days
  }

  public getActivityChange(): number {
    return this.activity.last30Days - this.activity.prior30Days
  }

  public getMfaAdoption(): number | null {
    const { enabledUsers, eligibleUsers } = this.mfa

    return eligibleUsers > 0 ? enabledUsers / eligibleUsers : null
  }
}

export interface UserAdministrationAction {
  expected_version: number
  reason_code: AdministrationReasonCode
}

export class UserAdministrationActionDto implements UserAdministrationAction {
  public readonly expected_version: number
  public readonly reason_code: AdministrationReasonCode

  public constructor(payload: UserAdministrationAction) {
    this.expected_version = payload.expected_version
    this.reason_code = payload.reason_code
  }
}

export interface AdministrationUserUpdate extends UserAdministrationAction {
  status_id?: string
  role_ids?: string[]
}

export class UpdateUserAdministrationDto extends UserAdministrationActionDto {
  public readonly status_id?: string
  public readonly role_ids?: string[]

  public constructor(payload: AdministrationUserUpdate) {
    super(payload)
    this.status_id = payload.status_id
    this.role_ids = payload.role_ids ? [...payload.role_ids] : undefined
  }
}

export type AdministrationUserSort =
  | 'user.createdAt'
  | 'profile.name.last'
  | 'user.identity.email'
  | 'fullname'
  | 'user.metadata.last_sign_in'

export interface AdministrationUsersQuery {
  search?: string
  order?: SortOrder
  page?: number
  take?: number
  sort?: AdministrationUserSort
}

export class AdministrationUsersQueryDto implements AdministrationUsersQuery {
  public readonly search: string
  public readonly order: SortOrder
  public readonly page: number
  public readonly take: number
  public readonly sort: AdministrationUserSort

  public constructor(payload: AdministrationUsersQuery = {}) {
    this.search = payload.search ?? ''
    this.order = payload.order ?? 'ASC'
    this.page = payload.page ?? 1
    this.take = payload.take ?? 25
    this.sort = payload.sort ?? 'user.createdAt'
  }
}
