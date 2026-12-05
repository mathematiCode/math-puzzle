import styled from 'styled-components';

interface MaxPiecesIndicatorProps {
  /** How many puzzle pieces are currently in play (tray + board). */
  current: number;
  /** The maximum pieces allowed for this level (from levels.json). */
  max: number;
}

/**
 * Shown above the board (issue #143). Displays the number of puzzle pieces
 * currently in use versus the maximum allowed for the level. The count is
 * dynamic: splitting a piece raises it, combining lowers it. Styled as a light
 * orange pill with black text to match the "Level Complete" badge (LockBadge);
 * when the player goes over the allowed maximum the count turns red as a warning.
 */
function MaxPiecesIndicator({ current, max }: MaxPiecesIndicatorProps) {
  const overLimit = current > max;
  return (
    <Wrapper
      data-testid="max-pieces-indicator"
      aria-label={`Maximum pieces: ${current} of ${max} used`}
    >
      <Label>Maximum Pieces:</Label>
      <Count data-testid="max-pieces-count" $overLimit={overLimit}>
        {current} / {max}
      </Count>
    </Wrapper>
  );
}

// Light orange pill with black text, mirroring the "Level Complete" LockBadge.
const Wrapper = styled.div`
  display: flex;
  align-items: baseline;
  justify-content: center;
  gap: 8px;
  white-space: nowrap;
  padding: 10px 24px;
  border-radius: 8px;
  background-color: hsl(38, 87%, 70%);
  color: black;
  font-weight: 600;
  line-height: 1;
  box-shadow: 0 0 10px 0 rgba(0, 0, 0, 0.5);

  @media (max-width: 750px) {
    padding: 8px 14px;
    gap: 6px;
  }
`;

const Label = styled.span`
  font-size: 1.05rem;

  @media (max-width: 750px) {
    font-size: 0.9rem;
  }
`;

const Count = styled.span<{ $overLimit: boolean }>`
  font-size: 1.15rem;
  font-variant-numeric: tabular-nums;
  /* Red warns when the player is over the allowed maximum. */
  color: ${({ $overLimit }) => ($overLimit ? 'hsl(0, 72%, 40%)' : 'inherit')};

  @media (max-width: 750px) {
    font-size: 1rem;
  }
`;

export default MaxPiecesIndicator;
