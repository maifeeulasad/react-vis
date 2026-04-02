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
import type {Margin} from 'utils/chart-utils';
import type {AnimationStyle} from 'animation';
import PropTypes from 'prop-types';
import equal from 'deep-equal';

import {getCombinedClassName} from 'utils/styling-utils';

import {
  extractScalePropsFromProps,
  getMissingScaleProps,
  getOptionalScaleProps,
  getXYPlotValues
} from 'utils/scales-utils';
import {
  getStackedData,
  getSeriesChildren,
  getSeriesPropsFromChildren
} from 'utils/series-utils';
import {
  getInnerDimensions,
  MarginPropType,
  DEFAULT_MARGINS
} from 'utils/chart-utils';
import {AnimationPropType} from 'animation';
import {
  CONTINUOUS_COLOR_RANGE,
  EXTENDED_DISCRETE_COLOR_RANGE,
  SIZE_RANGE,
  OPACITY_TYPE
} from 'theme';

import CanvasWrapper from './series/canvas-wrapper';

const ATTRIBUTES = [
  'x',
  'y',
  'radius',
  'angle',
  'color',
  'fill',
  'stroke',
  'opacity',
  'size'
];

// more precise row/data types used across the plot
type SeriesRow = Record<string, number | string | boolean | null | undefined>;
type SeriesData = SeriesRow[];

/**
 * Remove parents from tree formatted data. deep-equal doesnt play nice with data
 * that has circular structures, so we make every node single directional by pruning the parents.
 * @param {Array} data - the data object to have circular deps resolved in
 * @returns {Array} the sanitized data
 */
function cleanseData(data: Array<SeriesData | unknown>): Array<SeriesData | unknown> {
  return data.map(series => {
    if (!Array.isArray(series)) {
      return series;
    }
    return series.map(row => ({...(row as SeriesRow), parent: null}));
  });
}

/**
 * Wrapper on the deep-equal method for checking equality of next props vs current props
 * @param {Object} scaleMixins - Scale object.
 * @param {Object} nextScaleMixins - Scale object.
 * @param {Boolean} hasTreeStructure - Whether or not to cleanse the data of possible cyclic structures
 * @returns {Boolean} whether or not the two mixins objects are equal
 */
interface ScaleMixins {
  _allData?: Array<SeriesData | null>;
  [key: string]: unknown;
}

function getAllDataFromMixins(mixins: ScaleMixins) {
  return mixins._allData;
}

function checkIfMixinsAreEqual(
  nextScaleMixins: Record<string, unknown>,
  scaleMixins: Record<string, unknown>,
  hasTreeStructure: boolean
): boolean {
  const nextAllData = getAllDataFromMixins(nextScaleMixins);
  const scaleAllData = getAllDataFromMixins(scaleMixins);
  const newMixins = {
    ...nextScaleMixins,
    _allData: hasTreeStructure ? cleanseData(nextAllData ?? []) : nextAllData
  };
  const oldMixins = {
    ...scaleMixins,
    _allData: hasTreeStructure ? cleanseData(scaleAllData ?? []) : scaleAllData
  };
  // it's hard to say if this function is reasonable?
  return equal(newMixins, oldMixins);
}

interface XYPlotProps {
  animation?: AnimationStyle | null;
  className?: string;
  dontCheckIfEmpty?: boolean;
  height: number;
  margin?: Margin | number;
  onClick?: (e: React.SyntheticEvent) => void;
  onDoubleClick?: (e: React.SyntheticEvent) => void;
  onMouseDown?: (e: React.SyntheticEvent) => void;
  onMouseUp?: (e: React.SyntheticEvent) => void;
  onMouseEnter?: (e: React.SyntheticEvent) => void;
  onMouseLeave?: (e: React.SyntheticEvent) => void;
  onMouseMove?: (e: React.SyntheticEvent) => void;
  onTouchStart?: (e: React.SyntheticEvent) => void;
  onTouchMove?: (e: React.SyntheticEvent) => void;
  onTouchEnd?: (e: React.SyntheticEvent) => void;
  onTouchCancel?: (e: React.SyntheticEvent) => void;
  onWheel?: (e: React.WheelEvent) => void;
  stackBy?: typeof ATTRIBUTES[number];
  style?: React.CSSProperties;
  width: number;
  children?: React.ReactNode;
  hasTreeStructure?: boolean;
  [key: string]: unknown;
}

interface XYPlotState {
  scaleMixins: ScaleMixins;
  data: Array<SeriesData | null>;
}

class XYPlot extends React.Component<XYPlotProps, XYPlotState> {
  // store refs to series instances in a typed map instead of using `this as any`
  private seriesRefs: Record<string, React.Component | null> = {};

  static get defaultProps(): Partial<XYPlotProps> {
    return {
      className: ''
    };
  }

  static displayName = 'XYPlot';

  static get propTypes() {
    return {
      animation: AnimationPropType,
      className: PropTypes.string,
      dontCheckIfEmpty: PropTypes.bool,
      height: PropTypes.number.isRequired,
      margin: MarginPropType,
      onClick: PropTypes.func,
      onDoubleClick: PropTypes.func,
      onMouseDown: PropTypes.func,
      onMouseUp: PropTypes.func,
      onMouseEnter: PropTypes.func,
      onMouseLeave: PropTypes.func,
      onMouseMove: PropTypes.func,
      onTouchStart: PropTypes.func,
      onTouchMove: PropTypes.func,
      onTouchEnd: PropTypes.func,
      onTouchCancel: PropTypes.func,
      onWheel: PropTypes.func,
      stackBy: PropTypes.oneOf(ATTRIBUTES),
      style: PropTypes.object,
      width: PropTypes.number.isRequired
    };
  }

  constructor(props: XYPlotProps) {
    super(props);
    const {stackBy} = props;
    const children = getSeriesChildren(props.children);
    const data = getStackedData(children, stackBy) as Array<SeriesData | null>;
    this.state = {
      scaleMixins: XYPlot._getScaleMixins(data, props),
      data
    };
  }

  static getDerivedStateFromProps(nextProps: XYPlotProps, prevState: XYPlotState) {
    const children = getSeriesChildren(nextProps.children);
    const nextData = getStackedData(children, nextProps) as Array<SeriesData | null>;
    const {scaleMixins} = prevState;
    const nextScaleMixins = XYPlot._getScaleMixins(nextData, nextProps);
    if (
      !checkIfMixinsAreEqual(
        nextScaleMixins,
        scaleMixins,
        nextProps.hasTreeStructure ?? false
      )
    ) {
      return {
        scaleMixins: nextScaleMixins,
        data: nextData
      } as XYPlotState;
    }

    return null;
  }


  /**
   * Trigger click related callbacks if they are available.
   * @param {React.SyntheticEvent} event Click event.
   * @private
   */
  _clickHandler = (event: React.SyntheticEvent) => {
    const {onClick} = this.props;
    if (onClick) {
      onClick(event);
    }
  };

  /**
   * Trigger doule-click related callbacks if they are available.
   * @param {React.SyntheticEvent} event Double-click event.
   * @private
   */
  _doubleClickHandler = (event: React.SyntheticEvent) => {
    const {onDoubleClick} = this.props;
    if (onDoubleClick) {
      onDoubleClick(event);
    }
  };

  /**
   * Prepare the child components (including series) for rendering.
   * @returns {Array} Array of child components.
   * @private
   */
  _getClonedChildComponents() {
    const props = this.props;
    const {animation} = this.props;
    const {scaleMixins, data} = this.state;
    const dimensions = getInnerDimensions(this.props, DEFAULT_MARGINS);
    const children = React.Children.toArray(this.props.children).filter(React.isValidElement) as React.ReactElement[];
    type SeriesProp = Record<string, unknown> & {seriesIndex?: number};
    const seriesProps = getSeriesPropsFromChildren(children) as SeriesProp[];
    const XYPlotValues = getXYPlotValues(props, children) as Record<string, unknown>[];
    const isClassComponent = (element: React.ReactElement): element is React.ReactElement<any, React.ComponentClass<any>> => {
      const t = element.type as React.ElementType;
      return typeof t === 'function' && (t as {prototype?: {render?: Function}}).prototype?.render != null;
    };
    return children.map((child, index) => {
      let dataProps: {data?: SeriesData | null} | null = null;
      if (seriesProps[index] && typeof seriesProps[index].seriesIndex === 'number') {
        const {seriesIndex} = seriesProps[index];
        dataProps = {data: data[seriesIndex]};
      }
      return React.cloneElement(child, {
        ...dimensions,
        animation,
        ...(dataProps && isClassComponent(child)
          ? {
              ref: (ref: React.Component | null) => {
                this.seriesRefs[`series${seriesProps[index].seriesIndex}`] = ref;
              }
            }
          : {}),
        ...seriesProps[index],
        ...scaleMixins,
        ...(child.props as Record<string, unknown>),
        ...(XYPlotValues[index] || {}),
        ...dataProps
      });
    });
  }
  /**
   * Get the list of scale-related settings that should be applied by default.
   * @param {Object} props Object of props.
   * @returns {Object} Defaults.
   * @private
   */
  static _getDefaultScaleProps(props: XYPlotProps) {
    const {innerWidth, innerHeight} = getInnerDimensions(
      props,
      DEFAULT_MARGINS
    );

    const colorRanges = ['color', 'fill', 'stroke'].reduce((acc, attr) => {
      const range =
        props[`${attr}Type`] === 'category'
          ? EXTENDED_DISCRETE_COLOR_RANGE
          : CONTINUOUS_COLOR_RANGE;
      return {...acc, [`${attr}Range`]: range};
    }, {});

    return {
      xRange: [0, innerWidth],
      yRange: [innerHeight, 0],
      ...colorRanges,
      opacityType: OPACITY_TYPE,
      sizeRange: SIZE_RANGE
    };
  }

  /**
   * Get the map of scales from the props, apply defaults to them and then pass
   * them further.
   * @param {Object} data Array of all data.
   * @param {Object} props Props of the component.
   * @returns {Object} Map of scale-related props.
   * @private
   */
  static _getScaleMixins(data: Array<SeriesData | null>, props: XYPlotProps) {
    const filteredData = data.filter((d: SeriesData | null) => Boolean(d)) as SeriesData[];
    const allData = ([] as SeriesData[]).concat(...filteredData);

    const defaultScaleProps = XYPlot._getDefaultScaleProps(props);
    const optionalScaleProps = getOptionalScaleProps(props);
    const userScaleProps = extractScalePropsFromProps(props, ATTRIBUTES);
    const missingScaleProps = getMissingScaleProps(
      {
        ...defaultScaleProps,
        ...optionalScaleProps,
        ...userScaleProps
      },
      allData,
      ATTRIBUTES
    );
    const children = getSeriesChildren(props.children) as React.ReactElement[];
    const zeroBaseProps: Record<string, number> = {};
    const adjustBy = new Set<string>();
    const adjustWhat = new Set<number>();
    children.forEach((child: React.ReactElement | null, index: number) => {
      if (!child || !data[index]) {
        return;
      }
      ATTRIBUTES.forEach((attr: string) => {
        type ParentConfig = {isDomainAdjustmentNeeded?: boolean; zeroBaseValue?: boolean};
        type ParentConfigProvider = {getParentConfig?: (attr: string, props: Record<string, unknown>) => ParentConfig};
        const childType = child.type as unknown as ParentConfigProvider;
        const parentConfig: ParentConfig = childType && typeof childType.getParentConfig === 'function'
          ? childType.getParentConfig(attr, child.props as Record<string, unknown>)
          : {};
        const {isDomainAdjustmentNeeded, zeroBaseValue} = parentConfig;
        if (isDomainAdjustmentNeeded) {
          adjustBy.add(attr);
          adjustWhat.add(index);
        }
        if (zeroBaseValue) {
          const propsMap = props as unknown as Record<string, unknown>;
          const specifiedDomain = propsMap[`${attr}Domain`] as number[] | undefined | null;
          zeroBaseProps[`${attr}BaseValue`] = specifiedDomain && specifiedDomain.length ? specifiedDomain[0] : 0;
        }
      });
    });
    return {
      ...defaultScaleProps,
      ...zeroBaseProps,
      ...userScaleProps,
      ...missingScaleProps,
      _allData: data,
      _adjustBy: Array.from(adjustBy),
      _adjustWhat: Array.from(adjustWhat),
      _stackBy: props.stackBy
    };
  }

  /**
   * Checks if the plot is empty or not.
   * Currently checks the data only.
   * @returns {boolean} True for empty.
   * @private
   */
  _isPlotEmpty() {
    const {data} = this.state;
    return (
      !data ||
      !data.length ||
      !data.some(series => series && series.some(d => d))
    );
  }

  /**
   * Trigger mouse-down related callbacks if they are available.
   * @param {React.SyntheticEvent} event Mouse down event.
   * @private
   */
  _mouseDownHandler = (event: React.SyntheticEvent) => {
    const {onMouseDown, children} = this.props;
    if (onMouseDown) {
      onMouseDown(event);
    }
    const seriesChildren = getSeriesChildren(children);
    seriesChildren.forEach((_child, index) => {
      const component = this.seriesRefs[`series${index}`] as {onParentMouseDown?: (e: React.SyntheticEvent) => void} | undefined;
      if (component && component.onParentMouseDown) {
        component.onParentMouseDown(event);
      }
    });
  };

  /**
   * Trigger onMouseEnter handler if it was passed in props.
   * @param {React.SyntheticEvent} event Mouse enter event.
   * @private
   */
  _mouseEnterHandler = (event: React.SyntheticEvent) => {
    const {onMouseEnter, children} = this.props;
    if (onMouseEnter) {
      onMouseEnter(event);
    }
    const seriesChildren = getSeriesChildren(children);
    seriesChildren.forEach((_child, index) => {
      const component = this.seriesRefs[`series${index}`] as {onParentMouseEnter?: (e: React.SyntheticEvent) => void} | undefined;
      if (component && component.onParentMouseEnter) {
        component.onParentMouseEnter(event);
      }
    });
  };

  /**
   * Trigger onMouseLeave handler if it was passed in props.
   * @param {React.SyntheticEvent} event Mouse leave event.
   * @private
   */
  _mouseLeaveHandler = (event: React.SyntheticEvent) => {
    const {onMouseLeave, children} = this.props;
    if (onMouseLeave) {
      onMouseLeave(event);
    }
    const seriesChildren = getSeriesChildren(children);
    seriesChildren.forEach((_child, index) => {
      const component = this.seriesRefs[`series${index}`] as {onParentMouseLeave?: (e: React.SyntheticEvent) => void} | undefined;
      if (component && component.onParentMouseLeave) {
        component.onParentMouseLeave(event);
      }
    });
  };

  /**
   * Trigger movement-related callbacks if they are available.
   * @param {React.SyntheticEvent} event Mouse move event.
   * @private
   */
  _mouseMoveHandler = (event: React.SyntheticEvent) => {
    const {onMouseMove, children} = this.props;
    if (onMouseMove) {
      onMouseMove(event);
    }
    const seriesChildren = getSeriesChildren(children);
    seriesChildren.forEach((_child, index) => {
      const component = this.seriesRefs[`series${index}`] as {onParentMouseMove?: (e: React.SyntheticEvent) => void} | undefined;
      if (component && component.onParentMouseMove) {
        component.onParentMouseMove(event);
      }
    });
  };

  /**
   * Trigger mouse-up related callbacks if they are available.
   * @param {React.SyntheticEvent} event Mouse up event.
   * @private
   */
  _mouseUpHandler = (event: React.SyntheticEvent) => {
    const {onMouseUp, children} = this.props;
    if (onMouseUp) {
      onMouseUp(event);
    }
    const seriesChildren = getSeriesChildren(children);
    seriesChildren.forEach((_child, index) => {
      const component = this.seriesRefs[`series${index}`] as {onParentMouseUp?: (e: React.SyntheticEvent) => void} | undefined;
      if (component && component.onParentMouseUp) {
        component.onParentMouseUp(event);
      }
    });
  };

  /**
   * Trigger onTouchCancel handler if it was passed in props.
   * @param {React.SyntheticEvent} event Touch Cancel event.
   * @private
   */
  _touchCancelHandler = (event: React.SyntheticEvent) => {
    const {onTouchCancel} = this.props;
    if (onTouchCancel) {
      onTouchCancel(event);
    }
  };

  /**
   * Trigger onTouchEnd handler if it was passed in props.
   * @param {React.SyntheticEvent} event Touch End event.
   * @private
   */
  _touchEndHandler = (event: React.SyntheticEvent) => {
    const {onTouchEnd} = this.props;
    if (onTouchEnd) {
      onTouchEnd(event);
    }
  };

  /**
   * Trigger touch movement-related callbacks if they are available.
   * @param {React.SyntheticEvent} event Touch move event.
   * @private
   */
  _touchMoveHandler = (event: React.SyntheticEvent) => {
    const {onTouchMove, children} = this.props;
    if (onTouchMove) {
      onTouchMove(event);
    }
    const seriesChildren = getSeriesChildren(children);
    seriesChildren.forEach((_child, index) => {
      const component = this.seriesRefs[`series${index}`] as {onParentTouchMove?: (e: React.SyntheticEvent) => void} | undefined;
      if (component && component.onParentTouchMove) {
        component.onParentTouchMove(event);
      }
    });
  };

  /**
   * Trigger touch-start related callbacks if they are available.
   * @param {React.SyntheticEvent} event Touch start event.
   * @private
   */
  _touchStartHandler = (event: React.SyntheticEvent) => {
    const {onTouchStart, children} = this.props;
    if (onTouchStart) {
      onTouchStart(event);
    }
    const seriesChildren = getSeriesChildren(children);
    seriesChildren.forEach((_child, index) => {
      const component = this.seriesRefs[`series${index}`] as {onParentTouchStart?: (e: React.SyntheticEvent) => void} | undefined;
      if (component && component.onParentTouchStart) {
        component.onParentTouchStart(event);
      }
    });
  };

  renderCanvasComponents(components: React.ReactElement[]) {
    const componentsToRender = components.filter(
      (c: React.ReactElement) => {
        const t = c.type as {requiresSVG?: boolean; isCanvas?: boolean} | undefined;
        return c && t && t.requiresSVG === false && t.isCanvas === true;
      }
    );

    if (componentsToRender.length === 0) {
      return null;
    }
    const {
      marginLeft,
      marginTop,
      marginBottom,
      marginRight,
      innerHeight,
      innerWidth
    } = componentsToRender[0].props;
    return (
      <CanvasWrapper
        {...{
          innerHeight,
          innerWidth,
          marginLeft,
          marginTop,
          marginBottom,
          marginRight
        }}
      >
        {componentsToRender}
      </CanvasWrapper>
    );
  }

  render() {
    const {
      className,
      dontCheckIfEmpty,
      style,
      width,
      height,
      onWheel
    } = this.props;

    if (!dontCheckIfEmpty && this._isPlotEmpty()) {
      return (
        <div
          className={getCombinedClassName('rv-xy-plot', className)}
          style={{
            width: `${width}px`,
            height: `${height}px`,
            ...this.props.style
          }}
        />
      );
    }
    const components = this._getClonedChildComponents();
    return (
      <div
        style={{
          width: `${width}px`,
          height: `${height}px`
        }}
        className={getCombinedClassName('rv-xy-plot', className)}
      >
        <svg
          className="rv-xy-plot__inner"
          width={width}
          height={height}
          style={style}
          onClick={this._clickHandler}
          onDoubleClick={this._doubleClickHandler}
          onMouseDown={this._mouseDownHandler}
          onMouseUp={this._mouseUpHandler}
          onMouseMove={this._mouseMoveHandler}
          onMouseLeave={this._mouseLeaveHandler}
          onMouseEnter={this._mouseEnterHandler}
          onTouchStart={this._mouseDownHandler}
          onTouchMove={this._touchMoveHandler}
          onTouchEnd={this._touchEndHandler}
          onTouchCancel={this._touchCancelHandler}
          onWheel={onWheel}
        >
          {components.filter((c: React.ReactElement) => {
            const t = c.type as {requiresSVG?: boolean} | undefined;
            return c && t && t.requiresSVG;
          })}
        </svg>
        {this.renderCanvasComponents(components)}
        {components.filter((c: React.ReactElement) => {
          const t = c.type as {requiresSVG?: boolean; isCanvas?: boolean} | undefined;
          return c && t && !t.requiresSVG && !t.isCanvas;
        })}
      </div>
    );
  }
}



export default XYPlot;
