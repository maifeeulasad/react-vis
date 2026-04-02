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
import {
  hierarchy,
  pack,
  partition,
  treemapSquarify,
  treemapResquarify,
  treemapSlice,
  treemapDice,
  treemapSliceDice,
  treemapBinary,
  treemap
} from 'd3-hierarchy';

import {
  CONTINUOUS_COLOR_RANGE,
  DEFAULT_COLOR,
  DEFAULT_OPACITY,
  OPACITY_TYPE
} from 'theme';
import {AnimationPropType} from 'animation';
import {getAttributeFunctor, getMissingScaleProps} from 'utils/scales-utils';
import {MarginPropType, getInnerDimensions} from 'utils/chart-utils';
import type {HierarchyNode} from 'd3-hierarchy';

type TreemapData = {
  children?: any[];
  [key: string]: any;
};

interface TreemapProps {
  animation?: any;
  className?: string;
  data: TreemapData;
  height: number;
  hideRootNode?: boolean;
  margin?: {left?: number; right?: number; top?: number; bottom?: number} | number;
  mode?: string;
  onLeafClick?: (node: HierarchyNode<any>) => void;
  onLeafMouseOver?: (node: HierarchyNode<any>) => void;
  onLeafMouseOut?: (node: HierarchyNode<any>) => void;
  useCirclePacking?: boolean;
  padding: number;
  sortFunction?: (a: any, b: any, accessor?: (d: any) => number) => number;
  width: number;
  getSize?: (d: any) => number;
  getColor?: (d: any) => string;
  getLabel?: (d: any) => string;
  renderMode?: 'SVG' | 'DOM' | string;
  [key: string]: any;
}

import TreemapDOM from './treemap-dom';
import TreemapSVG from './treemap-svg';

const TREEMAP_TILE_MODES = {
  squarify: treemapSquarify,
  resquarify: treemapResquarify,
  slice: treemapSlice,
  dice: treemapDice,
  slicedice: treemapSliceDice,
  binary: treemapBinary
};

const TREEMAP_LAYOUT_MODES = ['circlePack', 'partition', 'partition-pivot'];

import type { Margin } from 'utils/chart-utils';

const defaultSortFunction = (a: any, b: any, accessor?: (d: any) => number) => {
  if (!accessor) {
    return 0;
  }
  return accessor(a) - accessor(b);
};
const defaultGetSize = (d: any) => d.size;
const defaultGetColor = (d: any) => d.color;
const defaultGetLabel = (d: any) => d.title;

const NOOP = (d: any) => d;

const ATTRIBUTES = ['opacity', 'color'];

const DEFAULT_MARGINS = {
  left: 40,
  right: 10,
  top: 10,
  bottom: 40
};

/**
 * Get the map of scale functions from the given props.
 * @param {Object} props Props for the component.
 * @returns {Object} Map of scale functions.
 * @private
 */
function _getScaleFns(props: TreemapProps): {opacity: ((d: any) => any) | null; color: ((d: any) => any) | null} {
  const {data} = props;
  const allData = (data && data.children) || [];

  // Adding _allData property to the object to reuse the existing
  // getAttributeFunctor function.
  const compatibleProps = {
    ...props,
    ...getMissingScaleProps(props, allData, ATTRIBUTES),
    _allData: allData
  } as Record<string, any>;
  return {
    opacity: getAttributeFunctor(compatibleProps, 'opacity'),
    color: getAttributeFunctor(compatibleProps, 'color')
  };
}

function Treemap(props: TreemapProps) {
  const scales = _getScaleFns(props);
  const innerDimensions = getInnerDimensions(props, props.margin as Partial<Margin>);

  /**
   * Create the list of nodes to render.
   * @returns {Array} Array of nodes.
   * @private
   */
  function _getNodesToRender(): HierarchyNode<any>[] {
    const {innerWidth, innerHeight} = innerDimensions as {innerWidth: number; innerHeight: number};
    const {data, mode, padding, sortFunction, getSize} = props;
    if (!data) {
      return [];
    }

    if (mode === 'partition' || mode === 'partition-pivot') {
      const partitionFunction = partition()
        .size(
          mode === 'partition-pivot'
            ? [innerHeight, innerWidth]
            : [innerWidth, innerHeight]
        )
        .padding(padding as number);
      const structuredInput = hierarchy(data as any)
        .sum(getSize as (d: any) => number)
        .sort((a: any, b: any) => (sortFunction as any)(a, b, getSize));
      const mappedNodes = partitionFunction(structuredInput).descendants();
      if (mode === 'partition-pivot') {
        mappedNodes.forEach(node => {
          const y0 = (node as any).y0;
          const y1 = (node as any).y1;
          const x0 = (node as any).x0;
          const x1 = (node as any).x1;
          (node as any).x0 = y0;
          (node as any).x1 = y1;
          (node as any).y0 = x0;
          (node as any).y1 = x1;
        });
        return mappedNodes as HierarchyNode<any>[];
      }
      return mappedNodes as HierarchyNode<any>[];
    }
    if (mode === 'circlePack') {
      const packingFunction = pack()
        .size([innerWidth, innerHeight])
        .padding(padding as number);
      const structuredInput = hierarchy(data as any)
        .sum(getSize as (d: any) => number)
        .sort((a: any, b: any) => (sortFunction as any)(a, b, getSize));
      return packingFunction(structuredInput).descendants() as HierarchyNode<any>[];
    }

    const tileFn = TREEMAP_TILE_MODES[mode as keyof typeof TREEMAP_TILE_MODES];
      const treemapingFunction = treemap()
      .tile(tileFn)
      .size([innerWidth, innerHeight])
      .padding(padding as number);
    const structuredInput = hierarchy(data as any)
      .sum(getSize as (d: any) => number)
      .sort((a: any, b: any) => (sortFunction as any)(a, b, getSize));
    return treemapingFunction(structuredInput).descendants() as HierarchyNode<any>[];
  }

  const {renderMode} = props;
  const nodes = _getNodesToRender();
  const TreemapElement = renderMode === 'SVG' ? TreemapSVG : TreemapDOM;

  return <TreemapElement {...props} getLabel={props.getLabel ?? defaultGetLabel} mode={props.mode ?? 'squarify'} nodes={nodes} scales={scales} />;
}

Treemap.displayName = 'Treemap';
Treemap.propTypes = {
  animation: AnimationPropType,
  className: PropTypes.string,
  data: PropTypes.object.isRequired,
  height: PropTypes.number.isRequired,
  hideRootNode: PropTypes.bool,
  margin: MarginPropType,
  mode: PropTypes.oneOf(
    Object.keys(TREEMAP_TILE_MODES).concat(TREEMAP_LAYOUT_MODES)
  ),
  onLeafClick: PropTypes.func,
  onLeafMouseOver: PropTypes.func,
  onLeafMouseOut: PropTypes.func,
  useCirclePacking: PropTypes.bool,
  padding: PropTypes.number.isRequired,
  sortFunction: PropTypes.func,
  width: PropTypes.number.isRequired,
  getSize: PropTypes.func,
  getColor: PropTypes.func
};

Treemap.defaultProps = {
  className: '',
  colorRange: CONTINUOUS_COLOR_RANGE,
  _colorValue: DEFAULT_COLOR,
  data: {
    children: []
  },
  hideRootNode: false,
  margin: DEFAULT_MARGINS,
  mode: 'squarify',
  onLeafClick: NOOP,
  onLeafMouseOver: NOOP,
  onLeafMouseOut: NOOP,
  opacityType: OPACITY_TYPE,
  _opacityValue: DEFAULT_OPACITY,
  padding: 1,
  sortFunction: defaultSortFunction,
  getSize: defaultGetSize,
  getColor: defaultGetColor,
  getLabel: defaultGetLabel
};
export default Treemap;
