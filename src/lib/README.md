# Relief

**Every pixel is a place.** Relief is a design language of one bit, and an Angular component library that draws everything in tiles.

See it at [captains-chest.com/relief](https://captains-chest.com/relief/). The source is at [captainDuckay/relief](https://github.com/captainDuckay/relief).

## Install

Relief is on GitHub Packages. Tell npm where to find it, in the `.npmrc` of your project:

```ini
@captainduckay:registry=https://npm.pkg.github.com
```

GitHub asks for a token even for a public package. [Make a classic token with only `read:packages`](https://github.com/settings/tokens/new?scopes=read:packages&description=npm) and keep it in the `.npmrc` of your home folder, never in the project:

```ini
//npm.pkg.github.com/:_authToken=YOUR_TOKEN
```

```sh
npm install @captainduckay/relief
```

## Use

Add the design tokens to the global styles:

```css
@import '@captainduckay/relief/styles/relief.css';
```

Then draw on a plane:

```ts
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ReliefButton, ReliefSurface, ReliefText } from '@captainduckay/relief';

@Component({
  selector: 'app-root',
  imports: [ReliefButton, ReliefSurface, ReliefText],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <rl-surface hue="teal">
      <rl-text text="Every pixel is a place" />
      <button rl-button label="Hello"></button>
    </rl-surface>
  `,
})
export class App {}
```

## Licence

[MIT](LICENSE)
