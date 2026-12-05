import type { ImageProps, ImageSourcePropType } from 'react-native';

import { useMemo } from 'react';
import { Image } from 'react-native';
import * as z from 'zod';

import { useTheme } from '@/theme';
import getAssetsContext from '@/theme/assets/getAssetsContext';

type Properties = {
  readonly extension?: string;
  readonly path: string;
  readonly variantOverride?: 'dark' | 'default';
} & Omit<ImageProps, 'source'>;

const images = getAssetsContext('images');

function AssetByVariant({
  extension = 'png',
  path,
  variantOverride = undefined,
  ...props
}: Properties) {
  const { variant } = useTheme();
  const activeVariant = variantOverride ?? variant;

  const image = useMemo(() => {
    const getDefaultSource = () =>
      z.custom<ImageSourcePropType>().parse(images(`./${path}.${extension}`));

    try {
      if (activeVariant === 'default') {
        return getDefaultSource();
      }

      try {
        return z
          .custom<ImageSourcePropType>()
          .parse(images(`./${activeVariant}/${path}.${extension}`));
      } catch (error) {
        console.warn(
          `Couldn't load the image: ${path}.${extension} for the variant ${activeVariant}, Fallback to default`,
          error,
        );
        return getDefaultSource();
      }
    } catch (error) {
      console.error(`Couldn't load the image: ${path}`, error);
      return undefined;
    }
  }, [path, extension, activeVariant]);

  return image && <Image source={image} testID="variant-image" {...props} />;
}

export default AssetByVariant;
