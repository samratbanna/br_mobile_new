/**
 * Keyboard khule to form uske peeche na chhupe — bottom sheets, login aur
 * lambe forms sab yahi pieces use karein.
 *
 * RN ka KeyboardAvoidingView yahan kaafi nahi hai: Android edge-to-edge hai,
 * isliye `adjustResize` window ko chhota nahi karta (Modal ke andar bhi nahi),
 * aur keyboard band hone par KAV status bar jitni khaali jagah chhod deta hai.
 */
import React, {useCallback, useEffect, useRef, useState} from 'react';
import {
  Keyboard,
  KeyboardEvent,
  LayoutAnimation,
  Platform,
  ScrollView,
  ScrollViewProps,
  StyleProp,
  TextInput,
  View,
  ViewStyle,
} from 'react-native';
import Modal, {ModalProps} from 'react-native-modal';
import {useSafeAreaInsets} from 'react-native-safe-area-context';

const IS_IOS = Platform.OS === 'ios';

/** iOS keyboard ke saath-saath hi layout hile; Android event me duration 0 hota hai */
const moveWithKeyboard = ({duration, easing}: KeyboardEvent) => {
  if (!duration || !easing) return;
  LayoutAnimation.configureNext({
    duration,
    update: {duration, type: LayoutAnimation.Types[easing] || 'keyboard'},
  });
};

/**
 * Keyboard safe area ke upar kitni jagah gher raha hai (band = 0).
 * iOS ki height me home indicator juda hota hai, Android ki me nav bar nahi —
 * isliye iOS me hi bottom inset ghatate hain.
 */
export function useKeyboardInset() {
  const {bottom} = useSafeAreaInsets();
  const [height, setHeight] = useState(() => (Keyboard.isVisible() ? (Keyboard.metrics()?.height ?? 0) : 0));

  useEffect(() => {
    const show = Keyboard.addListener(IS_IOS ? 'keyboardWillShow' : 'keyboardDidShow', e => {
      moveWithKeyboard(e);
      setHeight(e.endCoordinates.height);
    });
    const hide = Keyboard.addListener(IS_IOS ? 'keyboardWillHide' : 'keyboardDidHide', e => {
      moveWithKeyboard(e);
      setHeight(0);
    });
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  return Math.max(0, IS_IOS ? height - bottom : height);
}

/** Screen ke neeche tak jaane wala area jo keyboard khulne par utna hi chhota ho jaata hai */
export function KeyboardArea({children, style}: {children: React.ReactNode; style?: StyleProp<ViewStyle>}) {
  const inset = useKeyboardInset();
  return (
    <View pointerEvents="box-none" style={[{flex: 1}, style, {paddingBottom: inset}]}>
      {children}
    </View>
  );
}

/** Focus ya keyboard khulne ke itni der baad tak layout badle to field dobara dikhayein */
const SETTLE_MS = 1000;

/**
 * ScrollView jo focused input ko keyboard ke upar le aata hai.
 * `keepBelow` = field ke neeche aur kitna dikhna chahiye (jaise Login button).
 */
export function KeyboardScrollView({
  keepBelow = 24,
  onLayout,
  onScroll,
  onContentSizeChange,
  children,
  ...rest
}: ScrollViewProps & {keepBelow?: number}) {
  const scroll = useRef<ScrollView>(null);
  const box = useRef({offset: 0, viewport: 0, content: 0, focused: false, until: 0}).current;

  const reveal = useCallback(() => {
    const input = TextInput.State.currentlyFocusedInput();
    const content = (scroll.current as any)?.getInnerViewRef?.();
    if (!box.focused || !input || !content || !box.viewport) return;
    input.measureLayout(
      content,
      (_x, y, _w, h) => {
        const below = y + h + keepBelow - box.viewport;
        // field ka upar wala hissa hamesha dikhe, chahe neeche ki poori jagah na mile
        let to = Math.min(Math.max(box.offset, below), y - 12);
        to = Math.max(0, Math.min(to, box.content - box.viewport));
        if (Math.abs(to - box.offset) > 1) scroll.current?.scrollTo({y: to, animated: true});
      },
      () => {},
    );
  }, [keepBelow]);

  return (
    <ScrollView
      ref={scroll}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
      scrollEventThrottle={16}
      {...rest}
      // TextInput ke focus / blur yahan tak bubble hote hain
      onFocus={() => {
        box.focused = true;
        box.until = Date.now() + SETTLE_MS;
        reveal();
      }}
      onBlur={() => {
        box.focused = false;
      }}
      onScroll={e => {
        box.offset = e.nativeEvent.contentOffset.y;
        onScroll?.(e);
      }}
      onLayout={e => {
        const next = e.nativeEvent.layout.height;
        // chhota hua = keyboard khula (wahi field dobara tap karne par focus event nahi aata)
        if (next < box.viewport) box.until = Date.now() + SETTLE_MS;
        box.viewport = next;
        if (Date.now() < box.until) reveal();
        onLayout?.(e);
      }}
      onContentSizeChange={(w, h) => {
        box.content = h;
        if (Date.now() < box.until) reveal();
        onContentSizeChange?.(w, h);
      }}>
      {children}
    </ScrollView>
  );
}

/**
 * Neeche se khulne wali sheet, keyboard ke upar rehti hai. Andar ki sheet par
 * `flexShrink: 1` + `maxHeight` do aur fields `KeyboardScrollView` me rakho,
 * taaki chhote phone par bhi button dikhe.
 */
export function BottomSheet({
  visible,
  onClose,
  children,
  ...modal
}: Partial<Omit<ModalProps, 'isVisible' | 'style' | 'avoidKeyboard'>> & {
  visible: boolean;
  onClose: () => void;
  children: React.ReactNode;
}) {
  return (
    <Modal
      {...modal}
      isVisible={visible}
      onBackdropPress={onClose}
      onBackButtonPress={onClose}
      style={{margin: 0}}>
      <KeyboardArea style={{justifyContent: 'flex-end'}}>{children}</KeyboardArea>
    </Modal>
  );
}
