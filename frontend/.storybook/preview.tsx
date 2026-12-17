import { definePreview } from '@storybook/react-vite'
import addonA11y from '@storybook/addon-a11y'
import addonDocs from '@storybook/addon-docs'
import { Providers } from '../src/app/Providers'

export default definePreview({
  addons: [addonA11y(), addonDocs()],
  decorators: [
    (Story, context) => (
      <Providers key={context.id}>
        <Story />
      </Providers>
    ),
  ],
  parameters: {
    controls: {
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/i,
      },
    },
  },
})
