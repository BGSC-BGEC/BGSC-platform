import { apiClient } from './apiClient'

export interface WhatsAppConfigView {
  configured: boolean
  has_access_token: boolean
  phone_number_id: string | null
  effective_phone_number_id: string | null
  default_destination: string | null
  category_destinations: Record<string, string>
  template_name: string | null
  effective_template_name: string | null
  template_lang: string | null
  updated_by: string | null
  updated_at: string | null
}

export interface UpdateWhatsAppConfigPayload {
  default_destination?: string | null
  category_destinations?: Record<string, string>
  phone_number_id?: string | null
  template_name?: string | null
  template_lang?: string | null
}

export const whatsappConfigService = {
  getConfig(): Promise<WhatsAppConfigView> {
    return apiClient.get<WhatsAppConfigView>('/notifications/whatsapp/config')
  },
  updateConfig(payload: UpdateWhatsAppConfigPayload): Promise<WhatsAppConfigView> {
    return apiClient.patch<WhatsAppConfigView>('/notifications/whatsapp/config', payload)
  },
}
