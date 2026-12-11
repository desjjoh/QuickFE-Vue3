import { AxiosService } from '@/api/request'
import { LibraryStartupDto, type iLibraryStartup } from '@/api/models/reference'

import { instance } from '../useLocalhostAPI'

const { parseResponse } = AxiosService

export interface PublicLibraryRoutes {
  getStartup: () => Promise<LibraryStartupDto>
}

export interface PublicRoutes {
  library: PublicLibraryRoutes
}

export function usePublicRoutes(): PublicRoutes {
  return { library: usePublicLibraryRoutes() }
}

export function usePublicLibraryRoutes(): PublicLibraryRoutes {
  async function getStartup(): Promise<LibraryStartupDto> {
    return instance
      .get<iLibraryStartup>('public/library/startup')
      .then(parseResponse(LibraryStartupDto))
  }

  return { getStartup }
}
