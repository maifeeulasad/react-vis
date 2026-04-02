import React from 'react';
import PropTypes from 'prop-types';

import DiscreteColorLegend, {DiscreteColorLegendProps} from 'legends/discrete-color-legend';
import {getCombinedClassName} from 'utils/styling-utils';

export interface SearchableDiscreteColorLegendProps extends DiscreteColorLegendProps {
  searchText?: string;
  onSearchChange?: (v: string) => void;
  searchPlaceholder?: string;
  searchFn?: (items: any[], s: string) => any[];
}

const defaultProps = {
  className: '',
  searchText: '',
  searchFn: (items: any[], s: string) =>
    items.filter(item => String(item.title || item).toLowerCase().indexOf(s) !== -1)
};

function SearchableDiscreteColorLegend(props: SearchableDiscreteColorLegendProps) {
  const {
    className,
    colors,
    height,
    items,
    onItemClick,
    onItemMouseEnter,
    onItemMouseLeave,
    onSearchChange,
    orientation,
    searchFn = defaultProps.searchFn,
    searchPlaceholder,
    searchText = '',
    width
  } = props;
  const onChange = onSearchChange
    ? ({target: {value}}: React.ChangeEvent<HTMLInputElement>) => onSearchChange(value)
    : undefined;
  const filteredItems = searchFn(items, searchText);
  return (
    <div
      className={getCombinedClassName('rv-search-wrapper', className)}
      style={{width, height}}
    >
      <form className="rv-search-wrapper__form">
        <input
          type="search"
          placeholder={searchPlaceholder}
          className="rv-search-wrapper__form__input"
          value={searchText}
          onChange={onChange}
        />
      </form>
      <div className="rv-search-wrapper__contents">
        <DiscreteColorLegend
          colors={colors}
          items={filteredItems}
          onItemClick={onItemClick}
          onItemMouseEnter={onItemMouseEnter}
          onItemMouseLeave={onItemMouseLeave}
          orientation={orientation}
        />
      </div>
    </div>
  );
}

SearchableDiscreteColorLegend.propTypes = {
  ...DiscreteColorLegend.propTypes,
  searchText: PropTypes.string,
  onSearchChange: PropTypes.func,
  searchPlaceholder: PropTypes.string,
  searchFn: PropTypes.func
};

SearchableDiscreteColorLegend.defaultProps = defaultProps;
SearchableDiscreteColorLegend.displayName = 'SearchableDiscreteColorLegend';

export default SearchableDiscreteColorLegend;
