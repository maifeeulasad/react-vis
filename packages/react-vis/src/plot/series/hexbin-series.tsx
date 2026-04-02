// Copyright (c) 2016 - 2017 Uber Technologies, Inc.
//
// Permission is hereby granted, free of charge, to any person obtaining a copy
// of this software and associated documentation files (the "Software"), to deal
// in the Software without restriction, including without limitation the rights
// to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
// copies of the Software, and to permit persons to whom the Software is
// furnished to do so, subject to the following conditions:
//
// The above copyright notice and this permission notice shall be included in
// all copies or substantial portions of the Software.
//
// THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
// IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
// FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
// AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
// LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
// OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
// THE SOFTWARE.

import React from 'react';
import PropTypes from 'prop-types';
import Animation from 'animation';
import {hexbin} from 'd3-hexbin';
import {scaleLinear} from 'd3-scale';

import {ANIMATED_SERIES_PROPS} from 'utils/series-utils';
import {getCombinedClassName} from 'utils/styling-utils';
import {CONTINUOUS_COLOR_RANGE} from 'theme';
import type {AnimationStyle} from 'animation';
import AbstractSeries from './abstract-series';

interface HexbinDatum {
  x: number;
  y: number;
  [key: string]: number | string | boolean | undefined | null | object;
}

interface HexbinSeriesProps {
  animation?: AnimationStyle | null;
  className?: string;
  colorRange?: string[];
  data?: HexbinDatum[];
  innerHeight?: number;
  innerWidth?: number;
  marginLeft?: number;
  marginTop?: number;
  radius?: number;
  sizeHexagonsWithCount?: boolean;
  style?: React.CSSProperties;
  xOffset?: number;
  yOffset?: number;
}

const predefinedClassName = 'rv-xy-plot__series rv-xy-plot__series--hexbin';

function getColorDomain(props: {countDomain?: [number, number] } | any, hexes: Array<{length: number}>) {
  const countDomain = props.countDomain as [number, number] | undefined;
  if (countDomain) {
    return countDomain;
  }
  return [0, Math.max(...hexes.map((row) => row.length))];
}

class HexbinSeries extends AbstractSeries {
  render() {
    const props = this.props as HexbinSeriesProps;
    const {
      animation,
      className,
      colorRange = CONTINUOUS_COLOR_RANGE,
      data = [],
      innerHeight = 0,
      innerWidth = 0,
      marginLeft = 0,
      marginTop = 0,
      radius = 20,
      sizeHexagonsWithCount = false,
      style,
      xOffset = 0,
      yOffset = 0
    } = props;

    if (!data || data.length === 0) {
      return null;
    }

    if (animation) {
      return (
        <Animation {...(this.props as HexbinSeriesProps)} animatedProps={ANIMATED_SERIES_PROPS}>
          <HexbinSeries {...(this.props as HexbinSeriesProps)} animation={null} />
        </Animation>
      );
    }
    const x = this._getAttributeFunctor('x') as (d: HexbinDatum) => number;
    const y = this._getAttributeFunctor('y') as (d: HexbinDatum) => number;

    const hex = (hexbin<HexbinDatum>()
      .x((d: HexbinDatum) => x(d) + xOffset)
      .y((d: HexbinDatum) => y(d) + yOffset)
      .radius(radius)
      .size([innerWidth, innerHeight]) as unknown) as {
      hexagon: (size?: number) => string;
      (data: HexbinDatum[]): Array<Array<HexbinDatum> & {x: number; y: number}>;
    };

    const hexagonPath = hex.hexagon();
    const hexes = hex(data as HexbinDatum[]);

    const countDomain = getColorDomain(this.props as any, hexes);
    const color = scaleLinear<string>()
      .domain(countDomain)
      .range(colorRange as string[]);
    const sizeScale = scaleLinear<number>()
      .domain(countDomain)
      .range([0, radius]);
    return (
      <g
        className={getCombinedClassName(predefinedClassName, className)}
        transform={`translate(${marginLeft},${marginTop})`}
      >
        {hexes.map((hexCell, i) => {
          const pathD = sizeHexagonsWithCount ? hex.hexagon(sizeScale(hexCell.length)) : hexagonPath;
          const attrs = {
            style,
            d: pathD,
            fill: (color(hexCell.length) as unknown) as string,
            transform: `translate(${hexCell.x}, ${hexCell.y})`,
            onClick: (e: React.SyntheticEvent) => this._valueClickHandler(hexCell as any, e),
            onContextMenu: (e: React.SyntheticEvent) => this._valueRightClickHandler(hexCell as any, e),
            onMouseOver: (e: React.SyntheticEvent) => this._valueMouseOverHandler(hexCell as any, e),
            onMouseOut: (e: React.SyntheticEvent) => this._valueMouseOutHandler(hexCell as any, e)
          };
          return <path key={String(i)} {...(attrs as React.SVGProps<SVGPathElement>)} />;
        })}
      </g>
    );
  }
}

HexbinSeries.propTypes = {
  ...AbstractSeries.propTypes,
  radius: PropTypes.number
};

HexbinSeries.defaultProps = {
  radius: 20,
  colorRange: CONTINUOUS_COLOR_RANGE,
  xOffset: 0,
  yOffset: 0
};

HexbinSeries.displayName = 'HexbinSeries';

export default HexbinSeries;
