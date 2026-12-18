import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import LocaleSwitcher from '../LocaleSwitcher.vue'

const localeState = vi.hoisted(() => ({ value: 'en' }))
const setLocaleMock = vi.hoisted(() => vi.fn())

vi.mock('vue-i18n', () => ({
  useI18n: () => ({
    locale: localeState,
    t: (key: string) => {
      const messages: Record<string, string> = {
        'locale.label': 'Language',
        'locale.switchTo': 'Switch language',
        'locale.current': 'Current language',
        'locale.loading': 'Changing language...',
        'locale.en.nativeName': 'English',
        'locale.en.description': 'English interface',
        'locale.zh.nativeName': '简体中文',
        'locale.zh.description': '中文界面'
      }
      return messages[key] ?? key
    }
  })
}))

vi.mock('@/i18n', () => ({
  availableLocales: [
    { code: 'en', name: 'English', nativeName: 'English', description: 'English interface' },
    { code: 'zh', name: 'Chinese', nativeName: '简体中文', description: '中文界面' }
  ],
  setLocale: (code: string) => setLocaleMock(code)
}))

const reload = vi.fn()

describe('LocaleSwitcher', () => {
  beforeEach(() => {
    setLocaleMock.mockReset().mockResolvedValue(undefined)
    reload.mockReset()
    vi.stubGlobal('location', { ...window.location, reload })
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('renders a compact accessible trigger and locale menu', async () => {
    const wrapper = mount(LocaleSwitcher, {
      global: {
        stubs: {
          Icon: true
        }
      }
    })

    const trigger = wrapper.get('[data-testid="locale-switcher-trigger"]')
    expect(trigger.attributes('aria-label')).toBe('Switch language')
    expect(trigger.attributes('aria-haspopup')).toBe('menu')
    expect(trigger.text()).toContain('English')

    await trigger.trigger('click')

    const menu = wrapper.get('[data-testid="locale-switcher-menu"]')
    expect(menu.attributes('role')).toBe('menu')
    expect(menu.text()).not.toContain('Current language')
    expect(menu.text()).not.toContain('English interface')
    expect(menu.text()).not.toContain('中文界面')
    expect(menu.text()).toContain('简体中文')
    expect(wrapper.findAll('[role="menuitemradio"]')).toHaveLength(2)
    expect(wrapper.findAll('.locale-option-code')).toHaveLength(0)
  })

  it('selects a locale and delegates persistence to i18n', async () => {
    const wrapper = mount(LocaleSwitcher, {
      global: {
        stubs: {
          Icon: true
        }
      }
    })

    await wrapper.get('[data-testid="locale-switcher-trigger"]').trigger('click')
    await wrapper.get('[data-testid="locale-option-zh"]').trigger('click')

    await flushPromises()
    expect(setLocaleMock).toHaveBeenCalledWith('zh')
    expect(reload).toHaveBeenCalledTimes(1)
    expect(setLocaleMock.mock.invocationCallOrder[0]).toBeLessThan(reload.mock.invocationCallOrder[0])
  })

  it('does not reload when the current language is chosen again', async () => {
    const wrapper = mount(LocaleSwitcher, { global: { stubs: { Icon: true } } })
    await wrapper.get('[data-testid="locale-switcher-trigger"]').trigger('click')
    await wrapper.get('[data-testid="locale-option-en"]').trigger('click')
    await flushPromises()
    expect(setLocaleMock).not.toHaveBeenCalled()
    expect(reload).not.toHaveBeenCalled()
  })

  it('can render as an icon-only neutral header control', () => {
    const wrapper = mount(LocaleSwitcher, {
      props: {
        iconOnly: true
      },
      global: {
        stubs: {
          Icon: true
        }
      }
    })

    const trigger = wrapper.get('[data-testid="locale-switcher-trigger"]')
    expect(trigger.classes()).toContain('locale-trigger-icon-only')
    expect(wrapper.get('.locale-trigger-value').classes()).toContain('locale-trigger-value-hidden')
    expect(wrapper.find('.locale-chevron').exists()).toBe(false)
    expect(wrapper.find('.locale-spinner').exists()).toBe(false)
  })

  it('does not include a visible loading affordance while changing locale', () => {
    const wrapper = mount(LocaleSwitcher, {
      global: {
        stubs: {
          Icon: true
        }
      }
    })

    expect(wrapper.html()).not.toContain('locale-spinner')
    expect(wrapper.html()).not.toContain('Changing language...')

    expect(wrapper.find('.locale-chevron').exists()).toBe(true)
  })
})
